import { TRACK_META } from "./lexicon-loader";
import { isThemeMode } from "./theme";
import { isTtsEngineId } from "./tts-catalog";
import {
  DECK_IDS,
  LEXICON_TRACKS,
  normalizeMasteryStatus,
  type CustomWeakWord,
  type DeckCursorMap,
  type EnglishSettings,
  type LexiconBundle,
  type LexiconTrack,
  type ProgressRecord,
} from "./types";

interface ExportPayloadV1 {
  schemaVersion: 1;
  exportedAt: string;
  settings: EnglishSettings;
  deckCursor: DeckCursorMap;
  progress: Record<string, ProgressRecord>;
  customWeakWords?: Record<string, CustomWeakWord>;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function sanitizeSettings(value: unknown): Partial<EnglishSettings> | undefined {
  if (!isPlainRecord(value)) return undefined;
  const out: Partial<EnglishSettings> = {};
  if (isThemeMode(value.theme)) {
    out.theme = value.theme;
  }
  if (value.accent === "en-US" || value.accent === "en-GB") {
    out.accent = value.accent;
  }
  if (value.rate === 0.75 || value.rate === 1) {
    out.rate = value.rate;
  }
  if (typeof value.autoSpeak === "boolean") {
    out.autoSpeak = value.autoSpeak;
  }
  if (typeof value.revealImmediate === "boolean") {
    out.revealImmediate = value.revealImmediate;
  }
  if (typeof value.skipKnown === "boolean") {
    out.skipKnown = value.skipKnown;
  }
  if (value.direction === "en-tr" || value.direction === "tr-en") {
    out.direction = value.direction;
  }
  if (value.order === "sequential" || value.order === "shuffle") {
    out.order = value.order;
  }
  if (typeof value.listeningMode === "boolean") {
    out.listeningMode = value.listeningMode;
  }
  if (
    value.listeningPauseSec === 2 ||
    value.listeningPauseSec === 3 ||
    value.listeningPauseSec === 4
  ) {
    out.listeningPauseSec = value.listeningPauseSec;
  }
  if (typeof value.listeningSpeakTurkish === "boolean") {
    out.listeningSpeakTurkish = value.listeningSpeakTurkish;
  }
  if (typeof value.listeningSpeakExample === "boolean") {
    out.listeningSpeakExample = value.listeningSpeakExample;
  }
  if (isTtsEngineId(value.ttsEngine)) {
    out.ttsEngine = value.ttsEngine;
  }
  if (typeof value.ttsVoice === "string" && value.ttsVoice.trim().length > 0) {
    out.ttsVoice = value.ttsVoice.trim().slice(0, 120);
  }
  if (
    typeof value.ttsTurkishVoice === "string" &&
    value.ttsTurkishVoice.trim().length > 0
  ) {
    out.ttsTurkishVoice = value.ttsTurkishVoice.trim().slice(0, 120);
  }
  if (value.exampleLayout === "carousel" || value.exampleLayout === "list") {
    out.exampleLayout = value.exampleLayout;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function sanitizeDeckCursor(value: unknown): Partial<DeckCursorMap> | undefined {
  if (!isPlainRecord(value)) return undefined;
  const out: Partial<DeckCursorMap> = {};
  for (const deckId of DECK_IDS) {
    const raw = value[deckId];
    if (isFiniteNumber(raw) && raw >= 0) {
      out[deckId] = Math.floor(raw);
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/**
 * Yerel ilerleme, ayarlar ve deste konumlarını v1 JSON olarak dışa aktarır.
 */
export function exportProgressJson(
  progress: Record<string, ProgressRecord>,
  settings: EnglishSettings,
  deckCursor: DeckCursorMap,
  customWeakWords?: Record<string, CustomWeakWord>
): string {
  const payload: ExportPayloadV1 = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    settings,
    deckCursor,
    progress,
    ...(customWeakWords && Object.keys(customWeakWords).length > 0
      ? { customWeakWords }
      : {}),
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * v1 JSON ilerleme yedeğini doğrular ve okur.
 * Eski sürümden gelen "emin-degilim" ve "aktif" kayıtları kayıpsız eşlenir.
 */
export function parseProgressJson(raw: string): {
  progress: Record<string, ProgressRecord>;
  settings?: Partial<EnglishSettings>;
  deckCursor?: Partial<DeckCursorMap>;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(
      "Geçersiz JSON biçimi. Lütfen geçerli bir ilerleme yedek dosyası seçin."
    );
  }

  if (!isPlainRecord(parsed)) {
    throw new Error("Yedek dosyası beklenen JSON nesne yapısında değil.");
  }

  if (parsed.schemaVersion !== undefined && parsed.schemaVersion !== 1) {
    throw new Error(
      `Desteklenmeyen yedek sürümü (${String(parsed.schemaVersion)}). Yalnızca v1 desteklenir.`
    );
  }

  if (!isPlainRecord(parsed.progress)) {
    throw new Error("Yedek dosyasında geçerli bir 'progress' nesnesi bulunamadı.");
  }

  const progress: Record<string, ProgressRecord> = {};
  for (const [key, rawRecord] of Object.entries(parsed.progress)) {
    if (!isPlainRecord(rawRecord)) {
      throw new Error(`'${key}' kaydı geçerli bir nesne değil.`);
    }

    const id = rawRecord.id === undefined ? key : rawRecord.id;
    if (typeof id !== "string" || !id.trim()) {
      throw new Error(`'${key}' kaydında geçersiz kimlik (id) alanı var.`);
    }

    const normalizedStatus = normalizeMasteryStatus(rawRecord.status);
    if (!normalizedStatus) {
      throw new Error(
        `'${id}' kaydında tanınmayan durum değeri: '${String(rawRecord.status)}'.`
      );
    }

    if (!isFiniteNumber(rawRecord.updatedAt)) {
      throw new Error(`'${id}' kaydında geçerli 'updatedAt' zaman damgası eksik.`);
    }

    if (rawRecord.note !== undefined && typeof rawRecord.note !== "string") {
      throw new Error(`'${id}' kaydındaki not alanı metin olmalıdır.`);
    }

    const record: ProgressRecord = {
      id,
      status: normalizedStatus,
      updatedAt: rawRecord.updatedAt,
      ...(rawRecord.note !== undefined ? { note: rawRecord.note } : {}),
    };

    progress[id] = record;
  }

  const settings = sanitizeSettings(parsed.settings);
  const deckCursor = sanitizeDeckCursor(parsed.deckCursor);

  return {
    progress,
    ...(settings ? { settings } : {}),
    ...(deckCursor ? { deckCursor } : {}),
  };
}

/**
 * Kayıt bazlı son-yazan-kazanır (LWW) birleştirme.
 */
export function mergeProgressMaps(
  local: Record<string, ProgressRecord>,
  remote: Record<string, ProgressRecord>
): { merged: Record<string, ProgressRecord>; added: number; updated: number } {
  const merged: Record<string, ProgressRecord> = {};
  for (const [id, rec] of Object.entries(local)) {
    merged[id] = { ...rec };
  }

  let added = 0;
  let updated = 0;

  for (const [id, remoteRec] of Object.entries(remote)) {
    const localRec = merged[id];
    if (!localRec) {
      merged[id] = { ...remoteRec };
      added += 1;
    } else if (remoteRec.updatedAt > localRec.updatedAt) {
      merged[id] = { ...remoteRec };
      updated += 1;
    }
  }

  return { merged, added, updated };
}

/**
 * "Bilmediklerimi kopyala" için yapay zekâya yapıştırılabilir kod listesi üretir.
 */
export function formatUnknownForClipboard(
  bundle: LexiconBundle,
  progress: Record<string, ProgressRecord>,
  customWeakWords?: Record<string, CustomWeakWord>
): string {
  const grouped = {} as Record<LexiconTrack, string[]>;
  for (const track of LEXICON_TRACKS) {
    grouped[track] = [];
  }

  let totalUnknown = 0;
  for (let i = 0; i < bundle.items.length; i += 1) {
    const item = bundle.items[i];
    if (progress[item.id]?.status === "bilmiyorum") {
      grouped[item.t].push(`${item.id} (${item.w})`);
      totalUnknown += 1;
    }
  }

  const customEntries: string[] = [];
  if (customWeakWords) {
    for (const word of Object.values(customWeakWords)) {
      if (progress[word.id]?.status === "bilmiyorum") {
        customEntries.push(`${word.w} (${word.tr})`);
        totalUnknown += 1;
      }
    }
  }

  if (totalUnknown === 0) {
    return "";
  }

  const lines: string[] = [`Bilmediklerim (${totalUnknown}):`];
  for (const track of LEXICON_TRACKS) {
    const entries = grouped[track];
    if (entries.length === 0) continue;
    lines.push(`- ${TRACK_META[track].label} (${entries.length}): ${entries.join(", ")}`);
  }
  if (customEntries.length > 0) {
    lines.push(`- Cümleden eklenen (${customEntries.length}): ${customEntries.join(", ")}`);
  }

  return lines.join("\n");
}
