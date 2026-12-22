import {
  LOCAL_NEURAL_VOICES,
  type TtsEngineId,
  type TtsVoiceOption,
} from "./tts-catalog";
import type { BrowserVoiceInfo, SpeechDeliveryStyle } from "./speech";
import type {
  DialogueLevel,
  DialogueLevelSummary,
  DialoguePlaybackSpeed,
  DialogueProgressSnapshot,
  DialogueScenario,
  DialogueScenarioRecord,
  DialogueSpeaker,
  DialogueSpeakerRole,
  DialogueStats,
  DialogueVoiceOverrides,
  ResolvedDialogueVoicePair,
  ResolvedSpeakerVoice,
} from "./dialogue-types";
import { DIALOGUE_LEVEL_ORDER } from "./dialogue-types";

export const DIALOGUE_PROGRESS_STORAGE_KEY = "ingilizce:dialogue-progress:v1";
export const DIALOGUE_VOICES_STORAGE_KEY = "ingilizce:dialogue-voices:v1";

export interface DialoguePlaybackModeConfig {
  id: DialoguePlaybackSpeed;
  label: string;
  shortLabel: string;
  rate: number;
  delivery: SpeechDeliveryStyle;
  turnPauseMs: number;
}

export const DIALOGUE_PLAYBACK_MODES: readonly DialoguePlaybackModeConfig[] = [
  {
    id: "normal",
    label: "Normal · 1.0×",
    shortLabel: "Normal",
    rate: 1,
    delivery: "natural",
    turnPauseMs: 520,
  },
  {
    id: "slow",
    label: "Yavaş · 0.78×",
    shortLabel: "Yavaş",
    rate: 0.78,
    delivery: "natural",
    turnPauseMs: 680,
  },
  {
    id: "articulated",
    label: "Tane tane",
    shortLabel: "Tane tane",
    rate: 0.78,
    delivery: "articulated",
    turnPauseMs: 780,
  },
] as const;

export function getDialoguePlaybackMode(
  speed: DialoguePlaybackSpeed
): DialoguePlaybackModeConfig {
  return (
    DIALOGUE_PLAYBACK_MODES.find((m) => m.id === speed) ??
    DIALOGUE_PLAYBACK_MODES[0]
  );
}

export function getNextDialoguePlaybackSpeed(
  current: DialoguePlaybackSpeed
): DialoguePlaybackSpeed {
  if (current === "normal") return "slow";
  if (current === "slow") return "articulated";
  return "normal";
}

/**
 * Gölgeleme (Shadowing) modunda konuşmacının cümlesi bittikten sonra
 * kullanıcının aynı ritimle tekrar edebilmesi için doğal yankı penceresi (ms).
 */
export function computeShadowingPauseMs(
  englishText: string,
  rate: number
): number {
  const words = englishText
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean).length;
  const safeRate = Math.max(0.65, Math.min(1.2, rate || 1));
  // Ortalama Amerikan konuşması ~370 ms/kelime; kullanıcının nefes alıp tekrar etmesi için 1.25× pay + 1100 ms nefes boşluğu
  const baseMs = Math.round((words * 420) / safeRate) + 1100;
  return Math.max(2400, Math.min(8200, baseMs));
}

// ---------------------------------------------------------------------------
// Çift Sesli (Dual-Voice) Çözümleyici — A ve B Her Koşulda İki Ayrı Sestir
// ---------------------------------------------------------------------------

const US_PIPER_VOICES: readonly TtsVoiceOption[] =
  LOCAL_NEURAL_VOICES.filter((v) => v.lang === "en-US");

const FEMALE_NAME_HINTS = [
  "samantha",
  "aria",
  "jenny",
  "ava",
  "allison",
  "zira",
  "victoria",
  "karen",
  "moira",
  "emma",
  "olivia",
  "joanna",
  "katherine",
  "michelle",
  "ana",
  "sara",
  "sarah",
  "susan",
  "clara",
  "lessac",
  "female",
];

const MALE_NAME_HINTS = [
  "ryan",
  "guy",
  "daniel",
  "alex",
  "david",
  "mark",
  "matthew",
  "fred",
  "tom",
  "christopher",
  "eric",
  "andrew",
  "brian",
  "steffan",
  "joe",
  "aaron",
  "male",
];

export function inferBrowserVoiceGender(name: string): "F" | "M" | "U" {
  const lower = name.toLowerCase();
  if (FEMALE_NAME_HINTS.some((hint) => lower.includes(hint))) return "F";
  if (MALE_NAME_HINTS.some((hint) => lower.includes(hint))) return "M";
  return "U";
}

export function formatShortBrowserVoiceName(name: string): string {
  const clean = name
    .replace(/^Microsoft\s+/i, "")
    .replace(/^Google\s+/i, "")
    .replace(/\s+Online\s*\(Natural\)/i, "")
    .replace(/\s*\(.*?\)\s*/g, " ")
    .replace(/\s+-\s+English.*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!clean) return "Cihaz Sesi";
  return clean.length > 18 ? `${clean.slice(0, 17)}…` : clean;
}

function getPiperVoiceMeta(voiceId: string): TtsVoiceOption | null {
  return LOCAL_NEURAL_VOICES.find((v) => v.id === voiceId) ?? null;
}

function pickPiperVoiceForGender(
  gender: "F" | "M",
  preferredId: string,
  availableIds: readonly string[],
  excludeId?: string
): string | null {
  const pool = availableIds.filter((id) => id !== excludeId);
  if (pool.length === 0) return null;
  if (pool.includes(preferredId)) return preferredId;

  // Aynı cinsiyet + US öncelikli
  const sameGenderUs = pool.find((id) => {
    const meta = getPiperVoiceMeta(id);
    return meta && meta.lang === "en-US" && meta.gender === gender;
  });
  if (sameGenderUs) return sameGenderUs;

  // Herhangi bir US sesi
  const anyUs = pool.find((id) => {
    const meta = getPiperVoiceMeta(id);
    return meta && meta.lang === "en-US";
  });
  if (anyUs) return anyUs;

  // Aynı cinsiyet (en-GB vb.)
  const sameGenderAny = pool.find((id) => {
    const meta = getPiperVoiceMeta(id);
    return meta && meta.gender === gender;
  });
  if (sameGenderAny) return sameGenderAny;

  return pool[0] ?? null;
}

function pickBrowserVoiceForGender(
  gender: "F" | "M",
  voices: readonly BrowserVoiceInfo[],
  excludeName?: string
): BrowserVoiceInfo | null {
  const pool = voices.filter((v) => v.name !== excludeName);
  if (pool.length === 0) return null;

  const score = (v: BrowserVoiceInfo): number => {
    let s = 0;
    const langLower = v.lang.toLowerCase();
    if (langLower === "en-us" || langLower.startsWith("en-us")) s += 30;
    else if (langLower.startsWith("en")) s += 12;
    if (v.isNatural) s += 20;
    const inferred = inferBrowserVoiceGender(v.name);
    if (inferred === gender) s += 40;
    else if (inferred === "U") s += 5;
    if (v.localService) s += 4;
    return s;
  };

  let best = pool[0];
  let bestScore = score(best);
  for (let i = 1; i < pool.length; i += 1) {
    const sc = score(pool[i]);
    if (sc > bestScore) {
      best = pool[i];
      bestScore = sc;
    }
  }
  return best;
}

function findSuggestedSecondPiperVoice(
  usedPiperVoiceId: string,
  otherSpeakerGender: "F" | "M"
): string {
  const oppositeGender = US_PIPER_VOICES.find(
    (v) => v.id !== usedPiperVoiceId && v.gender === otherSpeakerGender
  );
  if (oppositeGender) return oppositeGender.id;
  const anyOther = US_PIPER_VOICES.find((v) => v.id !== usedPiperVoiceId);
  return anyOther?.id ?? "en_US-ryan-medium";
}

function buildPiperResolved(
  speaker: DialogueSpeakerRole,
  voiceId: string
): ResolvedSpeakerVoice {
  const meta = getPiperVoiceMeta(voiceId);
  return {
    speaker,
    engine: "local-neural",
    voiceId,
    displayName: meta ? meta.shortName : voiceId,
    pitch: 1,
    isBrowserFallback: false,
  };
}

function buildBrowserResolved(
  speaker: DialogueSpeakerRole,
  voice: BrowserVoiceInfo | null,
  pitch: number,
  isBrowserFallback: boolean
): ResolvedSpeakerVoice {
  if (!voice) {
    return {
      speaker,
      engine: "browser",
      voiceId: "auto",
      displayName: speaker === "A" ? "Ses A" : "Ses B",
      pitch,
      isBrowserFallback,
    };
  }
  return {
    speaker,
    engine: "browser",
    voiceId: voice.name,
    displayName: formatShortBrowserVoiceName(voice.name),
    pitch,
    isBrowserFallback,
  };
}

export interface ResolveDialogueVoicePairInput {
  speakers: { A: DialogueSpeaker; B: DialogueSpeaker };
  preferredEngine: TtsEngineId;
  storedPiperVoices: readonly string[];
  browserVoices: readonly BrowserVoiceInfo[];
  overrides?: DialogueVoiceOverrides | null;
}

/**
 * Tane tane (`articulated`) görünümünde her nefes öbeğinin tam cümle içindeki
 * başlangıç kelime indeksini hesaplar; böylece `/` ayraçlı görünümde dahi
 * canlı kelime takibi her kelimede birebir eşleşerek çalışır.
 */
export function computeBreathGroupWordOffsets(
  breathGroups: readonly string[]
): number[] {
  const offsets: number[] = [];
  let cursor = 0;
  for (const grp of breathGroups) {
    offsets.push(cursor);
    const wordCount = grp
      .trim()
      .split(/\s+/)
      .filter((tok) => /[A-Za-z0-9]/.test(tok)).length;
    cursor += wordCount;
  }
  return offsets;
}

function areResolvedVoicesSame(
  a: ResolvedSpeakerVoice,
  b: ResolvedSpeakerVoice
): boolean {
  return (
    a.engine === b.engine &&
    a.voiceId === b.voiceId &&
    Math.abs(a.pitch - b.pitch) < 0.01
  );
}

/**
 * İki konuşmacılı diyalog için A ve B taraflarına HER KOŞULDA iki ayrı ses atar:
 * 0. Kullanıcının özel A/B seçimleri (indirili Piper veya Cihaz Sesi) global motordan bağımsız her zaman önceliklidir.
 * 1. Piper motorunda >= 2 ses indiriliyse: A ve B iki ayrı Piper nöral sesi alır (0 ms LRU önbellekli).
 * 2. Piper motorunda yalnızca 1 ses indiriliyse: Cinsiyete uyan konuşmacı Piper nöral sesi,
 *    diğer konuşmacı doğal perdede (pitch 1) ayrı bir Cihaz Sesi alır (+ 2. Piper sesi indirme önerisi).
 * 3. Cihaz Sesi motorunda (veya hiç Piper sesi yoksa): İki ayrı OS/tarayıcı sesi cinsiyete göre eşlenir.
 * 4. Cihazda yalnızca 1 tek İngilizce ses varsa: Doğal perde ayrımı (1.06 / 0.88) ile iki taraf yine ayrılır.
 */
export function resolveDialogueVoicePair(
  input: ResolveDialogueVoicePairInput
): ResolvedDialogueVoicePair {
  const {
    speakers,
    preferredEngine,
    storedPiperVoices,
    browserVoices,
    overrides,
  } = input;

  const storedSet = new Set(storedPiperVoices);
  const overrideA =
    overrides?.voiceA && overrides.voiceA !== "auto" ? overrides.voiceA : null;
  const overrideB =
    overrides?.voiceB && overrides.voiceB !== "auto" ? overrides.voiceB : null;

  // Özel kullanıcı seçimi geçerli bir indirilmiş Piper veya tarayıcı sesi ise global motordan bağımsız çöz
  const resolveExplicit = (
    role: DialogueSpeakerRole,
    voiceKey: string | null
  ): ResolvedSpeakerVoice | null => {
    if (!voiceKey) return null;
    if (storedSet.has(voiceKey)) {
      return buildPiperResolved(role, voiceKey);
    }
    const browserMatch = browserVoices.find((v) => v.name === voiceKey);
    if (browserMatch) {
      return buildBrowserResolved(
        role,
        browserMatch,
        1,
        preferredEngine === "local-neural"
      );
    }
    return null;
  };

  const explicitA = resolveExplicit("A", overrideA);
  const explicitB = resolveExplicit("B", overrideB);
  const isLocalNeuralPreferred = preferredEngine === "local-neural";

  const computeSuggestedPiper = (
    voiceA: ResolvedSpeakerVoice,
    voiceB: ResolvedSpeakerVoice
  ): string | null => {
    if (!isLocalNeuralPreferred) return null;
    if (storedPiperVoices.length >= 2) return null;
    if (storedPiperVoices.length === 1) {
      const usedId = storedPiperVoices[0];
      const otherGender =
        voiceA.engine === "local-neural" ? speakers.B.gender : speakers.A.gender;
      return findSuggestedSecondPiperVoice(usedId, otherGender);
    }
    return "en_US-lessac-medium";
  };

  const pickAutoForRole = (
    role: DialogueSpeakerRole,
    other: ResolvedSpeakerVoice | null
  ): ResolvedSpeakerVoice => {
    const sp = speakers[role];
    const excludePiperId =
      other?.engine === "local-neural" ? other.voiceId : undefined;
    const excludeBrowserName =
      other?.engine === "browser" && other.voiceId !== "auto"
        ? other.voiceId
        : undefined;

    // 1. Yerel nöral tercih ediliyorsa ve çakışmayan indirili Piper sesi varsa kullan
    if (isLocalNeuralPreferred && storedPiperVoices.length > 0) {
      const pickedPiper = pickPiperVoiceForGender(
        sp.gender,
        sp.preferredVoiceId,
        storedPiperVoices,
        excludePiperId
      );
      if (pickedPiper) {
        return buildPiperResolved(role, pickedPiper);
      }
    }

    // 2. Çakışmayan Cihaz Sesi (tarayıcı/OS) seç (pitch = 1, doğal ses)
    const pickedBrowser = pickBrowserVoiceForGender(
      sp.gender,
      browserVoices,
      excludeBrowserName
    );
    if (pickedBrowser) {
      return buildBrowserResolved(role, pickedBrowser, 1, isLocalNeuralPreferred);
    }

    // 3. Cihazda başka farklı ses yoksa (tek ses / 0 ses), yalnızca o zaman perde ayrımı uygula
    const fallbackBrowser = browserVoices[0] ?? null;
    let pitch = sp.gender === "F" ? 1.06 : 0.88;
    if (other && other.engine === "browser") {
      if (Math.abs(other.pitch - pitch) < 0.05) {
        pitch = other.pitch >= 1 ? 0.88 : 1.06;
      }
    }
    return buildBrowserResolved(role, fallbackBrowser, pitch, isLocalNeuralPreferred);
  };

  // İki tarafta da özel seçim varsa ve birbirinden farklıysa doğrudan kullan
  if (explicitA && explicitB && !areResolvedVoicesSame(explicitA, explicitB)) {
    return {
      A: explicitA,
      B: explicitB,
      areDistinct: true,
      suggestedSecondPiperVoiceId: computeSuggestedPiper(explicitA, explicitB),
    };
  }

  // Tek tarafta özel seçim varsa (veya ikisi çakıştıysa) önce sabit olanı tut, diğerini çakışmadan çöz
  if (explicitA) {
    const voiceB = pickAutoForRole("B", explicitA);
    return {
      A: explicitA,
      B: voiceB,
      areDistinct: !areResolvedVoicesSame(explicitA, voiceB),
      suggestedSecondPiperVoiceId: computeSuggestedPiper(explicitA, voiceB),
    };
  }

  if (explicitB) {
    const voiceA = pickAutoForRole("A", explicitB);
    return {
      A: voiceA,
      B: explicitB,
      areDistinct: !areResolvedVoicesSame(voiceA, explicitB),
      suggestedSecondPiperVoiceId: computeSuggestedPiper(voiceA, explicitB),
    };
  }

  // İkisi de "auto" iken: tek Piper sesi varsa cinsiyete uyan konuşmacıya ver
  if (isLocalNeuralPreferred && storedPiperVoices.length === 1) {
    const singlePiperId = storedPiperVoices[0];
    const singleMeta = getPiperVoiceMeta(singlePiperId);
    const assignPiperToA =
      !singleMeta ||
      singleMeta.gender === speakers.A.gender ||
      speakers.A.gender === speakers.B.gender;

    if (assignPiperToA) {
      const voiceA = buildPiperResolved("A", singlePiperId);
      const voiceB = pickAutoForRole("B", voiceA);
      return {
        A: voiceA,
        B: voiceB,
        areDistinct: !areResolvedVoicesSame(voiceA, voiceB),
        suggestedSecondPiperVoiceId: findSuggestedSecondPiperVoice(
          singlePiperId,
          speakers.B.gender
        ),
      };
    }

    const voiceB = buildPiperResolved("B", singlePiperId);
    const voiceA = pickAutoForRole("A", voiceB);
    return {
      A: voiceA,
      B: voiceB,
      areDistinct: !areResolvedVoicesSame(voiceA, voiceB),
      suggestedSecondPiperVoiceId: findSuggestedSecondPiperVoice(
        singlePiperId,
        speakers.A.gender
      ),
    };
  }

  // Genel otomatik çözüm (2+ Piper sesi, 2+ Cihaz sesi veya tek ses perde ayrımı)
  const voiceA = pickAutoForRole("A", null);
  const voiceB = pickAutoForRole("B", voiceA);

  return {
    A: voiceA,
    B: voiceB,
    areDistinct: !areResolvedVoicesSame(voiceA, voiceB),
    suggestedSecondPiperVoiceId: computeSuggestedPiper(voiceA, voiceB),
  };
}

// ---------------------------------------------------------------------------
// Kalıcı İlerleme & Ses Çifti Tercihi Depolama (localStorage)
// ---------------------------------------------------------------------------

const progressListeners = new Set<() => void>();

function notifyDialogueProgress(): void {
  for (const listener of progressListeners) {
    try {
      listener();
    } catch {
      // Dinleyici hatası diğerlerini etkilemez.
    }
  }
}

export function subscribeDialogueProgress(listener: () => void): () => void {
  progressListeners.add(listener);
  return () => {
    progressListeners.delete(listener);
  };
}

export function createEmptyDialogueProgress(): DialogueProgressSnapshot {
  return {
    version: 1,
    records: {},
    lastDialogueId: null,
  };
}

export function sanitizeDialogueProgress(raw: unknown): DialogueProgressSnapshot {
  if (!raw || typeof raw !== "object") return createEmptyDialogueProgress();
  const obj = raw as Record<string, unknown>;
  const rawRecords =
    obj.records && typeof obj.records === "object"
      ? (obj.records as Record<string, unknown>)
      : {};

  const records: Record<string, DialogueScenarioRecord> = {};
  for (const [id, val] of Object.entries(rawRecords)) {
    if (!id || !val || typeof val !== "object") continue;
    const r = val as Record<string, unknown>;
    const rawScore = r.bestPronunciationScore;
    const score =
      typeof rawScore === "number" && Number.isFinite(rawScore)
        ? Math.max(0, Math.min(100, Math.round(rawScore)))
        : null;
    records[id] = {
      completedListen: Boolean(r.completedListen),
      completedRoleplay: Boolean(r.completedRoleplay),
      completedShadowing: Boolean(r.completedShadowing),
      bestPronunciationScore: score,
      practiceCount:
        typeof r.practiceCount === "number" && r.practiceCount > 0
          ? Math.floor(r.practiceCount)
          : 0,
      updatedAt:
        typeof r.updatedAt === "number" && Number.isFinite(r.updatedAt)
          ? r.updatedAt
          : 0,
    };
  }

  return {
    version: 1,
    records,
    lastDialogueId:
      typeof obj.lastDialogueId === "string" && obj.lastDialogueId.trim()
        ? obj.lastDialogueId.trim()
        : null,
  };
}

export function loadDialogueProgress(): DialogueProgressSnapshot {
  if (typeof window === "undefined") return createEmptyDialogueProgress();
  try {
    const raw = window.localStorage.getItem(DIALOGUE_PROGRESS_STORAGE_KEY);
    if (!raw) return createEmptyDialogueProgress();
    return sanitizeDialogueProgress(JSON.parse(raw));
  } catch {
    return createEmptyDialogueProgress();
  }
}

export function saveDialogueProgress(snapshot: DialogueProgressSnapshot): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      DIALOGUE_PROGRESS_STORAGE_KEY,
      JSON.stringify(snapshot)
    );
  } catch {
    // Depolama kotası doluysa sessizce geç.
  }
  notifyDialogueProgress();
}

export function recordDialogueCompletion(
  scenarioId: string,
  update: {
    mode: "listen" | "roleplay" | "shadowing";
    pronunciationScore?: number | null;
  },
  now = Date.now()
): DialogueProgressSnapshot {
  const prev = loadDialogueProgress();
  const existing = prev.records[scenarioId] ?? {
    completedListen: false,
    completedRoleplay: false,
    completedShadowing: false,
    bestPronunciationScore: null,
    practiceCount: 0,
    updatedAt: 0,
  };

  const incomingScore =
    typeof update.pronunciationScore === "number" &&
    Number.isFinite(update.pronunciationScore)
      ? Math.max(0, Math.min(100, Math.round(update.pronunciationScore)))
      : null;

  const bestScore =
    incomingScore !== null
      ? existing.bestPronunciationScore !== null
        ? Math.max(existing.bestPronunciationScore, incomingScore)
        : incomingScore
      : existing.bestPronunciationScore;

  const next: DialogueProgressSnapshot = {
    version: 1,
    lastDialogueId: scenarioId,
    records: {
      ...prev.records,
      [scenarioId]: {
        completedListen:
          existing.completedListen || update.mode === "listen",
        completedRoleplay:
          existing.completedRoleplay || update.mode === "roleplay",
        completedShadowing:
          existing.completedShadowing || update.mode === "shadowing",
        bestPronunciationScore: bestScore,
        practiceCount: existing.practiceCount + 1,
        updatedAt: now,
      },
    },
  };

  saveDialogueProgress(next);
  return next;
}

export function resetDialogueProgress(): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(DIALOGUE_PROGRESS_STORAGE_KEY);
    } catch {
      // Sessiz geç.
    }
  }
  notifyDialogueProgress();
}

export function loadDialogueVoiceOverrides(): DialogueVoiceOverrides {
  if (typeof window === "undefined") return { voiceA: "auto", voiceB: "auto" };
  try {
    const raw = window.localStorage.getItem(DIALOGUE_VOICES_STORAGE_KEY);
    if (!raw) return { voiceA: "auto", voiceB: "auto" };
    const parsed = JSON.parse(raw) as Partial<DialogueVoiceOverrides>;
    return {
      voiceA:
        typeof parsed.voiceA === "string" && parsed.voiceA.trim()
          ? parsed.voiceA.trim()
          : "auto",
      voiceB:
        typeof parsed.voiceB === "string" && parsed.voiceB.trim()
          ? parsed.voiceB.trim()
          : "auto",
    };
  } catch {
    return { voiceA: "auto", voiceB: "auto" };
  }
}

export function saveDialogueVoiceOverrides(
  overrides: DialogueVoiceOverrides
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      DIALOGUE_VOICES_STORAGE_KEY,
      JSON.stringify(overrides)
    );
  } catch {
    // Sessiz geç.
  }
}

export function isDialogueScenarioCompleted(
  record: DialogueScenarioRecord | undefined
): boolean {
  if (!record) return false;
  return (
    record.completedListen ||
    record.completedRoleplay ||
    record.completedShadowing
  );
}

export function computeDialogueStats(
  progress: DialogueProgressSnapshot,
  scenarios: readonly DialogueScenario[]
): DialogueStats {
  let practicedCount = 0;
  let completedCount = 0;
  let roleplayCount = 0;
  let shadowingCount = 0;
  let scoreSum = 0;
  let scoreCount = 0;

  for (const s of scenarios) {
    const rec = progress.records[s.id];
    if (!rec) continue;
    if (rec.practiceCount > 0 || isDialogueScenarioCompleted(rec)) {
      practicedCount += 1;
    }
    if (isDialogueScenarioCompleted(rec)) {
      completedCount += 1;
    }
    if (rec.completedRoleplay) roleplayCount += 1;
    if (rec.completedShadowing) shadowingCount += 1;
    if (rec.bestPronunciationScore !== null) {
      scoreSum += rec.bestPronunciationScore;
      scoreCount += 1;
    }
  }

  return {
    totalScenarios: scenarios.length,
    practicedCount,
    completedCount,
    roleplayCount,
    shadowingCount,
    avgPronunciationScore:
      scoreCount > 0 ? Math.round(scoreSum / scoreCount) : null,
  };
}

export function computeDialogueLevelSummaries(
  progress: DialogueProgressSnapshot,
  scenarios: readonly DialogueScenario[]
): DialogueLevelSummary[] {
  return DIALOGUE_LEVEL_ORDER.map((level: DialogueLevel) => {
    const list = scenarios.filter((s) => s.level === level);
    let completed = 0;
    let practiced = 0;
    for (const item of list) {
      const rec = progress.records[item.id];
      if (!rec) continue;
      if (isDialogueScenarioCompleted(rec)) completed += 1;
      if (rec.practiceCount > 0 || isDialogueScenarioCompleted(rec)) {
        practiced += 1;
      }
    }
    return {
      level,
      total: list.length,
      completed,
      practiced,
    };
  });
}
