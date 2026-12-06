import { normalizeSearchText, TRACK_META } from "./lexicon-loader";
import { seedSrsFromStatus } from "./srs";
import {
  LEXICON_TRACKS,
  MASTERY_STATUSES,
  type ActivityDay,
  type ActivityMap,
  type EnglishSettings,
  type GithubSyncConfig,
  type LexiconBundle,
  type LexiconTrack,
  type MasteryStatus,
  type ProgressRecord,
  type SrsState,
} from "./types";

export const GITHUB_PAT_STORAGE_KEY = "ingilizce-gh-pat";

const VALID_STATUS_SET = new Set<string>(MASTERY_STATUSES);
const DAY_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const CEFR_FILENAME_PATTERN =
  /(?:^|[/\\_\-\s])(A1|A2|B1|B2|C1|C2)(?:[^a-zA-Z0-9]|$)/i;
const CEFR_HEADING_PATTERN =
  /^(?:#\s+|title:\s*["']?)(A1|A2|B1|B2|C1|C2)\b/im;
const CEFR_ROW_PATTERN =
  /^\|\s*(\d{4})\s*\|[^|]*\|[^|]*\|[^|]*\|\s*([^|]+?)\s*\|$/;
const CARD_HEADER_PATTERN =
  /^\s*###\s+`?((?:PV|GK|ED)-\d{3})`?\b.*?\[Durum:\s*([^\]]+)\]/i;

interface ExportPayloadV1 {
  schemaVersion: 1;
  exportedAt: string;
  settings: EnglishSettings;
  activity: ActivityMap;
  progress: Record<string, ProgressRecord>;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function validateSrsState(value: unknown, id: string): SrsState {
  if (!isPlainRecord(value)) {
    throw new Error(`'${id}' kaydındaki SRS verisi geçersiz.`);
  }
  const { due, stability, difficulty, reps, lapses, lastReview } = value;
  if (
    !isFiniteNumber(due) ||
    !isFiniteNumber(stability) ||
    !isFiniteNumber(difficulty) ||
    !isFiniteNumber(reps) ||
    !isFiniteNumber(lapses) ||
    !isFiniteNumber(lastReview)
  ) {
    throw new Error(`'${id}' kaydındaki SRS sayısal alanları eksik veya bozuk.`);
  }
  return { due, stability, difficulty, reps, lapses, lastReview };
}

function sanitizeGithubSyncConfig(value: unknown): GithubSyncConfig | undefined {
  if (!isPlainRecord(value)) return undefined;
  const { owner, repo, branch, path, lastSyncedAt } = value;
  if (
    typeof owner !== "string" ||
    typeof repo !== "string" ||
    typeof branch !== "string" ||
    typeof path !== "string"
  ) {
    return undefined;
  }
  return {
    owner,
    repo,
    branch,
    path,
    ...(isFiniteNumber(lastSyncedAt) ? { lastSyncedAt } : {}),
  };
}

function sanitizeSettings(value: unknown): Partial<EnglishSettings> | undefined {
  if (!isPlainRecord(value)) return undefined;
  const out: Partial<EnglishSettings> = {};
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
  if (value.batchSize === 20 || value.batchSize === 50 || value.batchSize === 0) {
    out.batchSize = value.batchSize;
  }
  const githubSync = sanitizeGithubSyncConfig(value.githubSync);
  if (githubSync) {
    out.githubSync = githubSync;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function sanitizeActivity(value: unknown): ActivityMap | undefined {
  if (!isPlainRecord(value)) return undefined;
  const out: ActivityMap = {};
  for (const [dayKey, rawDay] of Object.entries(value)) {
    if (!DAY_KEY_PATTERN.test(dayKey) || !isPlainRecord(rawDay)) continue;
    const checked = isFiniteNumber(rawDay.checked)
      ? Math.max(0, Math.floor(rawDay.checked))
      : 0;
    const reviewed = isFiniteNumber(rawDay.reviewed)
      ? Math.max(0, Math.floor(rawDay.reviewed))
      : 0;
    out[dayKey] = { checked, reviewed };
  }
  return out;
}

/**
 * Exports local English progress, settings (never PAT), and activity as v1 JSON.
 */
export function exportProgressJson(
  progress: Record<string, ProgressRecord>,
  settings: EnglishSettings,
  activity: ActivityMap
): string {
  const payload: ExportPayloadV1 = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    settings,
    activity,
    progress,
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Strictly validates and parses a v1 English progress JSON payload.
 */
export function parseProgressJson(raw: string): {
  progress: Record<string, ProgressRecord>;
  settings?: Partial<EnglishSettings>;
  activity?: ActivityMap;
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

    if (
      typeof rawRecord.status !== "string" ||
      !VALID_STATUS_SET.has(rawRecord.status)
    ) {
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
      status: rawRecord.status as MasteryStatus,
      updatedAt: rawRecord.updatedAt,
    };

    if (rawRecord.srs !== undefined) {
      record.srs = validateSrsState(rawRecord.srs, id);
    }
    if (rawRecord.note !== undefined) {
      record.note = rawRecord.note;
    }

    progress[id] = record;
  }

  const settings = sanitizeSettings(parsed.settings);
  const activity = sanitizeActivity(parsed.activity);

  return {
    progress,
    ...(settings ? { settings } : {}),
    ...(activity ? { activity } : {}),
  };
}

function cloneRecord(rec: ProgressRecord): ProgressRecord {
  return {
    ...rec,
    ...(rec.srs ? { srs: { ...rec.srs } } : {}),
  };
}

/**
 * Item-level Last-Write-Wins (LWW) merge keyed by record `updatedAt`.
 */
export function mergeProgressMaps(
  local: Record<string, ProgressRecord>,
  remote: Record<string, ProgressRecord>
): { merged: Record<string, ProgressRecord>; added: number; updated: number } {
  const merged: Record<string, ProgressRecord> = {};
  for (const [id, rec] of Object.entries(local)) {
    merged[id] = cloneRecord(rec);
  }

  let added = 0;
  let updated = 0;

  for (const [id, remoteRec] of Object.entries(remote)) {
    const localRec = merged[id];
    if (!localRec) {
      merged[id] = cloneRecord(remoteRec);
      added += 1;
    } else if (remoteRec.updatedAt > localRec.updatedAt) {
      merged[id] = cloneRecord(remoteRec);
      updated += 1;
    }
  }

  return { merged, added, updated };
}

/**
 * Merges daily activity maps by keeping the higher count per calendar day.
 */
export function mergeActivityMaps(
  local: ActivityMap,
  remote: ActivityMap
): ActivityMap {
  const merged: ActivityMap = {};
  for (const [day, stats] of Object.entries(local)) {
    merged[day] = { checked: stats.checked, reviewed: stats.reviewed };
  }
  for (const [day, stats] of Object.entries(remote)) {
    const existing: ActivityDay | undefined = merged[day];
    if (!existing) {
      merged[day] = { checked: stats.checked, reviewed: stats.reviewed };
    } else {
      merged[day] = {
        checked: Math.max(existing.checked, stats.checked),
        reviewed: Math.max(existing.reviewed, stats.reviewed),
      };
    }
  }
  return merged;
}

function parseTurkishStatus(rawStatus: string): MasteryStatus | null {
  const stripped = rawStatus.replace(/[`*_~]/g, "").trim();
  if (!stripped || stripped === "—" || stripped === "–" || stripped === "-") {
    return null;
  }

  const norm = normalizeSearchText(stripped);
  if (norm === "biliyorum") return "biliyorum";
  if (norm === "bilmiyorum") return "bilmiyorum";
  if (norm === "emin degilim" || norm === "emin-degilim") return "emin-degilim";
  if (norm === "aktif" || norm === "aktif kullaniyorum") return "aktif";
  return null;
}

function detectCefrTrack(filename: string, content: string): LexiconTrack | null {
  const fromName = filename.match(CEFR_FILENAME_PATTERN);
  if (fromName) {
    return fromName[1].toUpperCase() as LexiconTrack;
  }
  const fromHeading = content.match(CEFR_HEADING_PATTERN);
  if (fromHeading) {
    return fromHeading[1].toUpperCase() as LexiconTrack;
  }
  return null;
}

/**
 * Imports progress from Obsidian Markdown files:
 *  - CEFR word tables (`A1-Kelimeler.md` .. `C2-Kelimeler.md`)
 *  - Card guides (`Phrasal-Verbs-ve-Kaliplar.md` PV/GK, `Dogal-Esdizimler.md` ED)
 */
export function importVaultMarkdown(
  filename: string,
  content: string,
  now = Date.now()
): {
  records: Record<string, ProgressRecord>;
  count: number;
  detectedTrack: string;
} {
  const cleanContent = content.replace(/^\uFEFF/, "");
  const lines = cleanContent.split(/\r?\n/);
  const records: Record<string, ProgressRecord> = {};
  const cardTracks = new Set<string>();
  let sawCardHeader = false;

  for (const line of lines) {
    const cardMatch = line.match(CARD_HEADER_PATTERN);
    if (!cardMatch) continue;
    sawCardHeader = true;
    const code = cardMatch[1].toUpperCase();
    const rawStatus = cardMatch[2];
    cardTracks.add(code.slice(0, 2));

    const status = parseTurkishStatus(rawStatus);
    if (!status) continue;

    const srs = seedSrsFromStatus(status, undefined, now);
    records[code] = {
      id: code,
      status,
      updatedAt: now,
      ...(srs ? { srs } : {}),
    };
  }

  if (sawCardHeader) {
    return {
      records,
      count: Object.keys(records).length,
      detectedTrack: Array.from(cardTracks).join("+"),
    };
  }

  const cefrLevel = detectCefrTrack(filename, cleanContent);
  if (cefrLevel) {
    for (const line of lines) {
      const rowMatch = line.match(CEFR_ROW_PATTERN);
      if (!rowMatch) continue;
      const code = rowMatch[1];
      const rawStatus = rowMatch[2];
      const status = parseTurkishStatus(rawStatus);
      if (!status) continue;

      const id = `${cefrLevel}-${code}`;
      const srs = seedSrsFromStatus(status, undefined, now);
      records[id] = {
        id,
        status,
        updatedAt: now,
        ...(srs ? { srs } : {}),
      };
    }

    return {
      records,
      count: Object.keys(records).length,
      detectedTrack: cefrLevel,
    };
  }

  return {
    records: {},
    count: 0,
    detectedTrack: "UNKNOWN",
  };
}

/**
 * Generates a paste-ready Turkish Markdown study summary grouped by track,
 * listing exact counts and codes of `bilmiyorum` and `emin-degilim` items.
 */
export function exportAgentSummary(
  bundle: LexiconBundle,
  progress: Record<string, ProgressRecord>
): string {
  const today = new Date().toISOString().slice(0, 10);

  const perTrackStats = {} as Record<
    LexiconTrack,
    {
      total: number;
      aktif: number;
      biliyorum: number;
      eminDegilim: number;
      bilmiyorum: number;
      none: number;
      unknownItems: string[];
      unsureItems: string[];
    }
  >;

  for (const track of LEXICON_TRACKS) {
    perTrackStats[track] = {
      total: 0,
      aktif: 0,
      biliyorum: 0,
      eminDegilim: 0,
      bilmiyorum: 0,
      none: 0,
      unknownItems: [],
      unsureItems: [],
    };
  }

  let totalAktif = 0;
  let totalBiliyorum = 0;
  let totalEminDegilim = 0;
  let totalBilmiyorum = 0;
  let totalNone = 0;

  for (let i = 0; i < bundle.items.length; i += 1) {
    const item = bundle.items[i];
    const bucket = perTrackStats[item.t];
    bucket.total += 1;

    const status = progress[item.id]?.status ?? "none";
    if (status === "aktif") {
      bucket.aktif += 1;
      totalAktif += 1;
    } else if (status === "biliyorum") {
      bucket.biliyorum += 1;
      totalBiliyorum += 1;
    } else if (status === "emin-degilim") {
      bucket.eminDegilim += 1;
      totalEminDegilim += 1;
      bucket.unsureItems.push(`\`${item.id}\` (${item.w})`);
    } else if (status === "bilmiyorum") {
      bucket.bilmiyorum += 1;
      totalBilmiyorum += 1;
      bucket.unknownItems.push(`\`${item.id}\` (${item.w})`);
    } else {
      bucket.none += 1;
      totalNone += 1;
    }
  }

  const lines: string[] = [
    `# İngilizce Çalışma Özeti (${today})`,
    "",
    `- **Toplam kayıt:** ${bundle.items.length}`,
    `- **Aktif:** ${totalAktif} · **Biliyorum:** ${totalBiliyorum} · **Emin değilim:** ${totalEminDegilim} · **Bilmiyorum:** ${totalBilmiyorum} · **Bakılmadı:** ${totalNone}`,
    "",
    "## İzlek Dağılımı",
    "",
    "| İzlek | Toplam | Aktif | Biliyorum | Emin Değilim | Bilmiyorum | Bakılmadı |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
  ];

  for (const track of LEXICON_TRACKS) {
    const s = perTrackStats[track];
    if (s.total === 0) continue;
    lines.push(
      `| **${track}** (${TRACK_META[track].label}) | ${s.total} | ${s.aktif} | ${s.biliyorum} | ${s.eminDegilim} | ${s.bilmiyorum} | ${s.none} |`
    );
  }

  lines.push("", "## Tekrar ve Zayıf Kayıtlar", "");

  let hasWeakTrack = false;
  for (const track of LEXICON_TRACKS) {
    const s = perTrackStats[track];
    if (s.unknownItems.length === 0 && s.unsureItems.length === 0) continue;
    hasWeakTrack = true;
    lines.push(`### ${track} — ${TRACK_META[track].label}`);
    if (s.unknownItems.length > 0) {
      lines.push(
        `- **Bilmiyorum (${s.unknownItems.length}):** ${s.unknownItems.join(", ")}`
      );
    }
    if (s.unsureItems.length > 0) {
      lines.push(
        `- **Emin değilim (${s.unsureItems.length}):** ${s.unsureItems.join(", ")}`
      );
    }
    lines.push("");
  }

  if (!hasWeakTrack) {
    lines.push(
      "Henüz `bilmiyorum` veya `emin değilim` olarak işaretlenmiş kayıt bulunmuyor."
    );
  }

  return lines.join("\n").trim();
}

export function getStoredGithubToken(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(GITHUB_PAT_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function setStoredGithubToken(token: string): void {
  if (typeof window === "undefined") return;
  try {
    const clean = token.trim();
    if (!clean) {
      window.localStorage.removeItem(GITHUB_PAT_STORAGE_KEY);
    } else {
      window.localStorage.setItem(GITHUB_PAT_STORAGE_KEY, clean);
    }
  } catch {
    // Ignore storage access errors in private browsing.
  }
}

export function encodeBase64Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  const chunkSize = 0x2000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export function decodeBase64Utf8(base64: string): string {
  const clean = base64.replace(/\s+/g, "");
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder("utf-8").decode(bytes);
}

export interface GithubSyncParams {
  token: string;
  owner: string;
  repo: string;
  branch: string;
  path: string;
  localProgress: Record<string, ProgressRecord>;
  localActivity: ActivityMap;
  settings: EnglishSettings;
  fetchImpl?: typeof fetch;
}

export interface GithubSyncResult {
  mergedProgress: Record<string, ProgressRecord>;
  mergedActivity: ActivityMap;
  added: number;
  updated: number;
  syncedAt: number;
  commitSha?: string;
  created: boolean;
}

function encodeRepoPath(repoPath: string): string {
  return repoPath
    .replace(/^\/+/, "")
    .split("/")
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

/**
 * Two-way item-level LWW synchronization with a GitHub repository JSON file
 * via the GitHub Contents API.
 */
export async function syncWithGitHubRepo(
  params: GithubSyncParams
): Promise<GithubSyncResult> {
  const token = params.token.trim();
  const owner = params.owner.trim();
  const repo = params.repo.trim();
  const branch = params.branch.trim() || "main";
  const cleanPath = params.path.trim().replace(/^\/+/, "");
  const fetcher = params.fetchImpl ?? fetch;

  if (!token) {
    throw new Error("GitHub eşitlemesi için kişisel erişim anahtarı (PAT) gerekli.");
  }
  if (!owner || !repo || !cleanPath) {
    throw new Error("GitHub depo sahibi, depo adı ve dosya yolu boş bırakılamaz.");
  }

  const encodedPath = encodeRepoPath(cleanPath);
  const baseUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}`;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };

  const getRes = await fetcher(`${baseUrl}?ref=${encodeURIComponent(branch)}`, {
    method: "GET",
    headers,
    cache: "no-store",
  });

  let remoteSha: string | undefined;
  let remoteProgress: Record<string, ProgressRecord> = {};
  let remoteActivity: ActivityMap = {};
  let created = false;

  if (getRes.status === 404) {
    created = true;
  } else if (getRes.status === 401 || getRes.status === 403) {
    throw new Error(
      "GitHub erişim anahtarı (PAT) geçersiz veya depo okuma/yazma izni yok."
    );
  } else if (!getRes.ok) {
    throw new Error(
      `GitHub uzak dosyası okunamadı (HTTP ${getRes.status}). Depo ve dal adını kontrol edin.`
    );
  } else {
    const fileJson = (await getRes.json()) as {
      sha?: unknown;
      content?: unknown;
      encoding?: unknown;
    };
    if (typeof fileJson.sha === "string") {
      remoteSha = fileJson.sha;
    }
    if (typeof fileJson.content === "string" && fileJson.content.trim()) {
      const decoded = decodeBase64Utf8(fileJson.content);
      const parsed = parseProgressJson(decoded);
      remoteProgress = parsed.progress;
      remoteActivity = parsed.activity ?? {};
    }
  }

  const { merged, added, updated } = mergeProgressMaps(
    params.localProgress,
    remoteProgress
  );
  const mergedActivity = mergeActivityMaps(params.localActivity, remoteActivity);

  const syncedAt = Date.now();
  const syncedSettings: EnglishSettings = {
    ...params.settings,
    githubSync: {
      owner,
      repo,
      branch,
      path: cleanPath,
      lastSyncedAt: syncedAt,
    },
  };

  const nextJson = exportProgressJson(merged, syncedSettings, mergedActivity);
  const commitStamp = new Date(syncedAt)
    .toISOString()
    .slice(0, 16)
    .replace("T", " ");

  const putBody: Record<string, string> = {
    message: `chore(ingilizce): sync progress (${commitStamp} UTC)`,
    content: encodeBase64Utf8(nextJson),
    branch,
  };
  if (remoteSha) {
    putBody.sha = remoteSha;
  }

  const putRes = await fetcher(baseUrl, {
    method: "PUT",
    headers: {
      ...headers,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(putBody),
  });

  if (putRes.status === 409) {
    throw new Error(
      "GitHub çakışması (409): Uzak dosya başka bir cihazda güncellendi. Lütfen eşitlemeyi yeniden deneyin."
    );
  }
  if (putRes.status === 401 || putRes.status === 403) {
    throw new Error(
      "GitHub deposuna yazma izni reddedildi. PAT 'Contents: Read and write' yetkisine sahip olmalıdır."
    );
  }
  if (putRes.status === 422) {
    throw new Error(
      "GitHub doğrulama hatası (422): Dal (branch) adını ve dosya yolunu kontrol edin."
    );
  }
  if (!putRes.ok) {
    throw new Error(
      `GitHub eşitleme kaydı başarısız oldu (HTTP ${putRes.status}).`
    );
  }

  let commitSha: string | undefined;
  try {
    const putData = (await putRes.json()) as { commit?: { sha?: unknown } };
    if (typeof putData?.commit?.sha === "string") {
      commitSha = putData.commit.sha;
    }
  } catch {
    // Commit SHA is informational only.
  }

  return {
    mergedProgress: merged,
    mergedActivity,
    added,
    updated,
    syncedAt,
    commitSha,
    created,
  };
}
