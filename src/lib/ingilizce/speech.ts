export interface SpeakOptions {
  accent: "en-US" | "en-GB";
  rate: number;
  onStart?: () => void;
  onEnd?: () => void;
}

// Module-level reference prevents Chrome/Safari from GC'ing an active utterance before `onend`.
let activeUtterance: SpeechSynthesisUtterance | null = null;
let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesListenerAttached = false;

const NOVELTY_VOICE_PATTERN =
  /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|compact|espeak|fred|good news|hysterical|junior|kathy|organ|pipe|princess|ralph|trinoids|whisper|wobble|zarvox)\b/i;

export function isSpeechSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof window.speechSynthesis !== "undefined" &&
    typeof SpeechSynthesisUtterance !== "undefined"
  );
}

/**
 * Normalizes platform voice locale tags (e.g. Android "en_US" -> "en-us").
 */
export function normalizeSpeechLang(lang: string): string {
  return lang.trim().replace(/_/g, "-").toLowerCase();
}

function refreshVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSupported()) return [];
  try {
    const list = window.speechSynthesis.getVoices();
    if (list.length > 0) {
      cachedVoices = list;
    }
  } catch {
    // Ignore restricted WebView voice errors.
  }
  return cachedVoices;
}

function ensureVoicesListener(): void {
  if (voicesListenerAttached || !isSpeechSupported()) return;
  voicesListenerAttached = true;

  const synth = window.speechSynthesis;
  const onChanged = () => {
    refreshVoices();
  };

  if (typeof synth.addEventListener === "function") {
    synth.addEventListener("voiceschanged", onChanged);
  } else {
    synth.onvoiceschanged = onChanged;
  }

  refreshVoices();
}

function scoreVoice(
  voice: SpeechSynthesisVoice,
  targetAccent: "en-US" | "en-GB"
): number {
  const normLang = normalizeSpeechLang(voice.lang || "");
  const targetLang = normalizeSpeechLang(targetAccent);

  let score = 0;
  if (normLang === targetLang) {
    score += 100;
  } else if (normLang.startsWith(`${targetLang}-`)) {
    score += 90;
  } else if (normLang === "en" || normLang.startsWith("en-")) {
    score += 20;
  } else {
    return -1000;
  }

  const name = (voice.name || "").toLowerCase();

  if (targetAccent === "en-US" && name.includes("google us english")) {
    score += 60;
  } else if (targetAccent === "en-GB" && name.includes("google uk english")) {
    score += 60;
  } else if (name.includes("google")) {
    score += 35;
  }

  if (name.includes("natural") || name.includes("neural")) {
    score += 55;
  }
  if (
    name.includes("enhanced") ||
    name.includes("premium") ||
    name.includes("siri")
  ) {
    score += 45;
  }

  if (
    targetAccent === "en-US" &&
    /\b(samantha|ava|allison|alex|aria|jenny|guy)\b/i.test(name)
  ) {
    score += 40;
  }
  if (
    targetAccent === "en-GB" &&
    /\b(daniel|serena|kate|martha|arthur|sonia|ryan|libby)\b/i.test(name)
  ) {
    score += 40;
  }

  if (voice.localService) {
    score += 10;
  }
  if (voice.default) {
    score += 5;
  }
  if (NOVELTY_VOICE_PATTERN.test(name)) {
    score -= 50;
  }

  return score;
}

export function selectBestVoice(
  voices: readonly SpeechSynthesisVoice[],
  accent: "en-US" | "en-GB"
): SpeechSynthesisVoice | null {
  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -1;

  for (let i = 0; i < voices.length; i += 1) {
    const voice = voices[i];
    const score = scoreVoice(voice, accent);
    if (score > bestScore) {
      bestScore = score;
      best = voice;
    }
  }

  return best;
}

export function stopSpeech(): void {
  activeUtterance = null;
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore synth cancel errors on locked tabs.
  }
}

/**
 * Speaks English text via Web Speech API.
 * Calls `cancel()` and `speak()` synchronously so iOS Safari preserves user-gesture trust.
 */
export function speakText(text: string, opts: SpeakOptions): boolean {
  const cleanText = text.trim();
  if (!cleanText || !isSpeechSupported()) {
    return false;
  }

  ensureVoicesListener();

  const synth = window.speechSynthesis;
  const voices = refreshVoices();
  const bestVoice = selectBestVoice(voices, opts.accent);

  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.lang = opts.accent;
  utterance.rate = Math.min(2, Math.max(0.5, opts.rate));
  utterance.pitch = 1;
  if (bestVoice) {
    utterance.voice = bestVoice;
  }

  let ended = false;
  const finish = () => {
    if (ended) return;
    ended = true;
    if (activeUtterance === utterance) {
      activeUtterance = null;
    }
    opts.onEnd?.();
  };

  utterance.onstart = () => {
    opts.onStart?.();
  };
  utterance.onend = finish;
  utterance.onerror = finish;

  activeUtterance = utterance;

  try {
    // Synchronous cancel + speak preserves user-activation gesture on iOS Safari.
    synth.cancel();
    if (synth.paused) {
      synth.resume();
    }
    synth.speak(utterance);
    return true;
  } catch {
    finish();
    return false;
  }
}
