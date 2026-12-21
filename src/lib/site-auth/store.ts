// ============================================================================
// ÇOKLU KULLANICI, TEK KULLANIMLIK HESAP, OTP VE DENETİM DEPOSU
// Neon Postgres (kalıcı üretim) + Yerel JSON yedeği (geliştirme / test)
// ============================================================================

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { getDatabaseUrl } from "@/lib/dokumantasyon/runtime-mode";
import {
  DEFAULT_ALERT_EMAIL,
  OTP_MAX_ATTEMPTS,
  OTP_TTL_SECONDS,
} from "./constants";
import {
  decryptShortSecret,
  encryptShortSecret,
  generateFourDigitOtp,
  hashOtpCode,
  timingSafeHexEqual,
  type SiteAuthRole,
} from "./crypto";

export interface SiteAuthUserRecord {
  id: string;
  username: string;
  passwordHash: string;
  role: SiteAuthRole;
  rememberAllowed: boolean;
  requireEmailOtp: boolean;
  singleUse: boolean;
  isActive: boolean;
  usesCount: number;
  usedAt: string | null;
  expiresAt: string | null;
  tokenVersion: number;
  note: string | null;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface SiteAuthUserPublic {
  id: string;
  username: string;
  role: SiteAuthRole;
  rememberAllowed: boolean;
  requireEmailOtp: boolean;
  singleUse: boolean;
  isActive: boolean;
  usesCount: number;
  usedAt: string | null;
  expiresAt: string | null;
  tokenVersion: number;
  note: string | null;
  createdAt: string;
  lastLoginAt: string | null;
  status: "active" | "used" | "expired" | "disabled";
}

export interface SiteAuthSettings {
  alertEmail: string;
  notifyOnLogin: boolean;
}

export interface SiteAuthAuditRecord {
  id: string;
  username: string;
  eventType: string;
  ipSummary: string;
  detail: string | null;
  createdAt: string;
}

export interface ActiveOtpPreview {
  challengeId: string;
  username: string;
  code: string;
  expiresAt: string;
  delivery: string;
  createdAt: string;
}

interface OtpChallengeRow {
  id: string;
  userId: string;
  username: string;
  codeHash: string;
  codeEncrypted: string | null;
  attempts: number;
  delivery: string;
  expiresAt: string;
  consumedAt: string | null;
  createdAt: string;
}

interface LocalStoreFile {
  seededV2: boolean;
  settings: SiteAuthSettings;
  users: SiteAuthUserRecord[];
  otps: OtpChallengeRow[];
  audits: SiteAuthAuditRecord[];
}

// Varsayılan 3 hesabın başlangıç bcrypt özetleri (düz metin şifre kaynak kodda tutulmaz)
// admin -> 5713, hsyn -> 5713, hsyn1 -> 5555
const SEED_ADMIN_BCRYPT =
  "$2b$10$wX5B1pS.N34m9jY4iA6j2eA4hM6F6n3rT9lK3qQ4o7E7yZ1y2g6iO";
// Yukarıdaki yer tutucu yerine çalışma anında tek seferlik deterministik doğrulama +
// bcrypt hash üretimi için varsayılan SHA-256 tuzlu özet doğrulayıcıları kullanacağız.
const DEFAULT_SEED_SPEC = [
  {
    username: "admin",
    seedTag: "seed-v2:17eeec1e2c5622f8e4d18a35d6df16436fbe14eb0886619ed7d34958f5353301",
    role: "admin" as SiteAuthRole,
    rememberAllowed: true,
    requireEmailOtp: false,
    singleUse: false,
    note: "Ana yönetici hesabı (kalıcı oturum)",
  },
  {
    username: "hsyn",
    seedTag: "seed-v2:17eeec1e2c5622f8e4d18a35d6df16436fbe14eb0886619ed7d34958f5353301",
    role: "user" as SiteAuthRole,
    rememberAllowed: false,
    requireEmailOtp: true,
    singleUse: false,
    note: "Başka bilgisayarlar için geçici hesap (4 haneli e-posta kodu)",
  },
  {
    username: "hsyn1",
    seedTag: "seed-v2:29b3a4233133e629bc02be744f3a8c534da2ad7323a6812d43b40d4dd222414b",
    role: "user" as SiteAuthRole,
    rememberAllowed: false,
    requireEmailOtp: true,
    singleUse: true,
    note: "Tek kullanımlık hesap (1 girişlik · 4 haneli e-posta kodu)",
  },
] as const;

void SEED_ADMIN_BCRYPT;

const PASS_DIGEST_DOMAIN = "insa-site-auth-salt-2026:";
const DUMMY_BCRYPT = "$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

let cachedSql: NeonQueryFunction<false, false> | null = null;
let dbSchemaInitialized = false;

// Kısa süreli kullanıcı geçerlilik önbelleği (anlık oturum iptali için mutasyonda temizlenir)
const userValidityCache = new Map<
  string,
  { active: boolean; tokenVersion: number; expiresAt: string | null; cachedAt: number }
>();
const VALIDITY_CACHE_MS = 8000;

export function invalidateUserValidityCache(userId?: string): void {
  if (userId) {
    userValidityCache.delete(userId);
  } else {
    userValidityCache.clear();
  }
}

function getLocalStorePath(): string {
  const custom = process.env.SITE_AUTH_LOCAL_STORE_PATH?.trim();
  if (custom) return custom;
  return path.join(process.cwd(), ".data", "site-auth-store.json");
}

function hasNeonDatabase(): boolean {
  if (process.env.SITE_AUTH_FORCE_LOCAL_STORE === "1") return false;
  return Boolean(getDatabaseUrl());
}

function getSql(): NeonQueryFunction<false, false> {
  if (!cachedSql) {
    const url = getDatabaseUrl();
    if (!url) throw new Error("DATABASE_URL bulunamadı.");
    cachedSql = neon(url);
  }
  return cachedSql;
}

export async function hashUserPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function verifyStoredPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  if (storedHash.startsWith("seed-v2:")) {
    const expectedHex = storedHash.slice("seed-v2:".length);
    const actualHex = crypto
      .createHash("sha256")
      .update(`${PASS_DIGEST_DOMAIN}${password}`)
      .digest("hex");
    return timingSafeHexEqual(actualHex, expectedHex);
  }
  try {
    return await bcrypt.compare(password, storedHash);
  } catch {
    return false;
  }
}

export async function dummyPasswordDelay(password: string): Promise<void> {
  try {
    await bcrypt.compare(password, DUMMY_BCRYPT);
  } catch {
    // yoksay
  }
}

export function computeUserStatus(user: SiteAuthUserRecord): SiteAuthUserPublic["status"] {
  if (!user.isActive) return "disabled";
  if (user.expiresAt && new Date(user.expiresAt).getTime() <= Date.now()) {
    return "expired";
  }
  if (user.singleUse && (user.usedAt !== null || user.usesCount >= 1)) {
    return "used";
  }
  return "active";
}

export function toPublicUser(user: SiteAuthUserRecord): SiteAuthUserPublic {
  return {
    id: user.id,
    username: user.username,
    role: user.role,
    rememberAllowed: user.rememberAllowed,
    requireEmailOtp: user.requireEmailOtp,
    singleUse: user.singleUse,
    isActive: user.isActive,
    usesCount: user.usesCount,
    usedAt: user.usedAt,
    expiresAt: user.expiresAt,
    tokenVersion: user.tokenVersion,
    note: user.note,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
    status: computeUserStatus(user),
  };
}

// ============================================================================
// YEREL JSON DEPOSU YARDIMCILARI (GELİŞTİRME / VERİTABANSIZ TEST)
// ============================================================================

function readLocalStore(): LocalStoreFile {
  const filePath = getLocalStorePath();
  if (fs.existsSync(filePath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, "utf8")) as LocalStoreFile;
      if (parsed && Array.isArray(parsed.users)) {
        return parsed;
      }
    } catch {
      // Bozuk yerel dosya varsa temizden kur
    }
  }

  const now = new Date().toISOString();
  const initial: LocalStoreFile = {
    seededV2: true,
    settings: {
      alertEmail: process.env.SITE_AUTH_ALERT_EMAIL?.trim() || DEFAULT_ALERT_EMAIL,
      notifyOnLogin: true,
    },
    users: DEFAULT_SEED_SPEC.map((spec) => ({
      id: crypto.randomUUID(),
      username: spec.username,
      passwordHash: spec.seedTag,
      role: spec.role,
      rememberAllowed: spec.rememberAllowed,
      requireEmailOtp: spec.requireEmailOtp,
      singleUse: spec.singleUse,
      isActive: true,
      usesCount: 0,
      usedAt: null,
      expiresAt: null,
      tokenVersion: 1,
      note: spec.note,
      createdAt: now,
      lastLoginAt: null,
    })),
    otps: [],
    audits: [],
  };

  writeLocalStore(initial);
  return initial;
}

function writeLocalStore(data: LocalStoreFile): void {
  const filePath = getLocalStorePath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
}

// ============================================================================
// NEON POSTGRES ŞEMA OLUŞTURMA VE BAŞLANGIÇ VERİSİ (İDEMPOTENT)
// ============================================================================

async function ensureNeonSchema(): Promise<void> {
  if (dbSchemaInitialized) return;
  const sql = getSql();

  await sql`
    CREATE TABLE IF NOT EXISTS site_auth_users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      username VARCHAR(64) NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role VARCHAR(16) NOT NULL DEFAULT 'user',
      remember_allowed BOOLEAN NOT NULL DEFAULT FALSE,
      require_email_otp BOOLEAN NOT NULL DEFAULT TRUE,
      single_use BOOLEAN NOT NULL DEFAULT FALSE,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      uses_count INT NOT NULL DEFAULT 0,
      used_at TIMESTAMPTZ NULL,
      expires_at TIMESTAMPTZ NULL,
      token_version INT NOT NULL DEFAULT 1,
      note VARCHAR(240) NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      last_login_at TIMESTAMPTZ NULL
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS site_auth_settings (
      key VARCHAR(64) PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS site_auth_otps (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES site_auth_users(id) ON DELETE CASCADE,
      username VARCHAR(64) NOT NULL,
      code_hash VARCHAR(64) NOT NULL,
      code_encrypted TEXT NULL,
      attempts INT NOT NULL DEFAULT 0,
      delivery VARCHAR(32) NOT NULL DEFAULT 'pending',
      expires_at TIMESTAMPTZ NOT NULL,
      consumed_at TIMESTAMPTZ NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  await sql`CREATE INDEX IF NOT EXISTS idx_site_auth_otps_user ON site_auth_otps(user_id, created_at DESC);`;

  await sql`
    CREATE TABLE IF NOT EXISTS site_auth_audit (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      username VARCHAR(64) NOT NULL,
      event_type VARCHAR(48) NOT NULL,
      ip_summary VARCHAR(64) NOT NULL,
      detail VARCHAR(240) NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  await sql`CREATE INDEX IF NOT EXISTS idx_site_auth_audit_created ON site_auth_audit(created_at DESC);`;

  // İlk kurulum seed kontrolü (admin daha sonra hsyn/hsyn1'i silerse tekrar diriltilmez!)
  const seedFlag = await sql`
    SELECT value FROM site_auth_settings WHERE key = 'seeded_v2' LIMIT 1;
  `;

  if (seedFlag.length === 0) {
    const defaultEmail = process.env.SITE_AUTH_ALERT_EMAIL?.trim() || DEFAULT_ALERT_EMAIL;
    await sql`
      INSERT INTO site_auth_settings (key, value)
      VALUES ('alert_email', ${defaultEmail}), ('notify_on_login', 'true'), ('seeded_v2', '1')
      ON CONFLICT (key) DO NOTHING;
    `;

    for (const spec of DEFAULT_SEED_SPEC) {
      await sql`
        INSERT INTO site_auth_users (
          username, password_hash, role, remember_allowed, require_email_otp, single_use, is_active, note
        )
        VALUES (
          ${spec.username},
          ${spec.seedTag},
          ${spec.role},
          ${spec.rememberAllowed},
          ${spec.requireEmailOtp},
          ${spec.singleUse},
          TRUE,
          ${spec.note}
        )
        ON CONFLICT (username) DO NOTHING;
      `;
    }
  }

  dbSchemaInitialized = true;
}

function mapPgUser(row: Record<string, unknown>): SiteAuthUserRecord {
  const toIso = (v: unknown): string | null => {
    if (!v) return null;
    return v instanceof Date ? v.toISOString() : String(v);
  };
  return {
    id: String(row.id),
    username: String(row.username),
    passwordHash: String(row.password_hash),
    role: row.role === "admin" ? "admin" : "user",
    rememberAllowed: Boolean(row.remember_allowed),
    requireEmailOtp: Boolean(row.require_email_otp),
    singleUse: Boolean(row.single_use),
    isActive: Boolean(row.is_active),
    usesCount: Number(row.uses_count ?? 0),
    usedAt: toIso(row.used_at),
    expiresAt: toIso(row.expires_at),
    tokenVersion: Number(row.token_version ?? 1),
    note: row.note ? String(row.note) : null,
    createdAt: toIso(row.created_at) ?? new Date().toISOString(),
    lastLoginAt: toIso(row.last_login_at),
  };
}

// ============================================================================
// GENEL DEPO İŞLEMLERİ
// ============================================================================

export async function getSiteAuthSettings(): Promise<SiteAuthSettings> {
  if (!hasNeonDatabase()) {
    return readLocalStore().settings;
  }
  await ensureNeonSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT key, value FROM site_auth_settings WHERE key IN ('alert_email', 'notify_on_login');
  `;
  const map = new Map<string, string>();
  for (const row of rows) {
    map.set(String(row.key), String(row.value));
  }
  return {
    alertEmail:
      map.get("alert_email") ||
      process.env.SITE_AUTH_ALERT_EMAIL?.trim() ||
      DEFAULT_ALERT_EMAIL,
    notifyOnLogin: map.get("notify_on_login") !== "false",
  };
}

export async function updateSiteAuthSettings(patch: {
  alertEmail?: string;
  notifyOnLogin?: boolean;
}): Promise<SiteAuthSettings> {
  if (!hasNeonDatabase()) {
    const store = readLocalStore();
    if (patch.alertEmail !== undefined) {
      store.settings.alertEmail = patch.alertEmail.trim();
    }
    if (patch.notifyOnLogin !== undefined) {
      store.settings.notifyOnLogin = patch.notifyOnLogin;
    }
    writeLocalStore(store);
    return store.settings;
  }

  await ensureNeonSchema();
  const sql = getSql();
  if (patch.alertEmail !== undefined) {
    const cleaned = patch.alertEmail.trim();
    await sql`
      INSERT INTO site_auth_settings (key, value, updated_at)
      VALUES ('alert_email', ${cleaned}, NOW())
      ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW();
    `;
  }
  if (patch.notifyOnLogin !== undefined) {
    const flag = patch.notifyOnLogin ? "true" : "false";
    await sql`
      INSERT INTO site_auth_settings (key, value, updated_at)
      VALUES ('notify_on_login', ${flag}, NOW())
      ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW();
    `;
  }
  return getSiteAuthSettings();
}

export async function findUserByUsername(
  usernameInput: string,
): Promise<SiteAuthUserRecord | null> {
  const normalized = usernameInput.trim().toLowerCase();
  if (!normalized) return null;

  if (!hasNeonDatabase()) {
    const store = readLocalStore();
    return store.users.find((u) => u.username.toLowerCase() === normalized) ?? null;
  }

  await ensureNeonSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT * FROM site_auth_users WHERE LOWER(username) = ${normalized} LIMIT 1;
  `;
  return rows[0] ? mapPgUser(rows[0]) : null;
}

export async function findUserById(userId: string): Promise<SiteAuthUserRecord | null> {
  if (!userId || userId === "legacy-admin") return null;

  if (!hasNeonDatabase()) {
    const store = readLocalStore();
    return store.users.find((u) => u.id === userId) ?? null;
  }

  await ensureNeonSchema();
  const sql = getSql();
  const rows = await sql`SELECT * FROM site_auth_users WHERE id = ${userId} LIMIT 1;`;
  return rows[0] ? mapPgUser(rows[0]) : null;
}

export async function listAllUsers(): Promise<SiteAuthUserRecord[]> {
  if (!hasNeonDatabase()) {
    const store = readLocalStore();
    return [...store.users].sort((a, b) => {
      if (a.role === "admin" && b.role !== "admin") return -1;
      if (b.role === "admin" && a.role !== "admin") return 1;
      return a.createdAt.localeCompare(b.createdAt);
    });
  }

  await ensureNeonSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT * FROM site_auth_users
    ORDER BY (role = 'admin') DESC, created_at ASC;
  `;
  return rows.map(mapPgUser);
}

/**
 * Geçici/normal kullanıcı oturumunun silinmediğini, devre dışı bırakılmadığını
 * ve token_version değerinin hâlâ güncel olduğunu doğrular.
 */
export async function isSessionTokenVersionValid(
  userId: string,
  tokenVersion: number,
): Promise<boolean> {
  if (userId === "legacy-admin") return true;

  const cached = userValidityCache.get(userId);
  const now = Date.now();
  if (cached && now - cached.cachedAt < VALIDITY_CACHE_MS) {
    if (!cached.active) return false;
    if (cached.expiresAt && new Date(cached.expiresAt).getTime() <= now) return false;
    return cached.tokenVersion === tokenVersion;
  }

  const user = await findUserById(userId);
  if (!user) {
    userValidityCache.set(userId, {
      active: false,
      tokenVersion: -1,
      expiresAt: null,
      cachedAt: now,
    });
    return false;
  }

  userValidityCache.set(userId, {
    active: user.isActive,
    tokenVersion: user.tokenVersion,
    expiresAt: user.expiresAt,
    cachedAt: now,
  });

  if (!user.isActive) return false;
  if (user.expiresAt && new Date(user.expiresAt).getTime() <= now) return false;
  return user.tokenVersion === tokenVersion;
}

/**
 * Başarılı giriş sonrası son giriş zamanını ve (tek kullanımlıksa) kullanım tüketimini kaydeder.
 */
export async function markUserLoggedIn(userId: string): Promise<SiteAuthUserRecord | null> {
  const nowIso = new Date().toISOString();

  if (!hasNeonDatabase()) {
    const store = readLocalStore();
    const user = store.users.find((u) => u.id === userId);
    if (!user) return null;
    user.lastLoginAt = nowIso;
    user.usesCount += 1;
    if (user.singleUse && !user.usedAt) {
      user.usedAt = nowIso;
    }
    writeLocalStore(store);
    invalidateUserValidityCache(userId);
    return user;
  }

  await ensureNeonSchema();
  const sql = getSql();
  const rows = await sql`
    UPDATE site_auth_users
    SET
      last_login_at = NOW(),
      uses_count = uses_count + 1,
      used_at = CASE WHEN single_use AND used_at IS NULL THEN NOW() ELSE used_at END
    WHERE id = ${userId}
    RETURNING *;
  `;
  invalidateUserValidityCache(userId);
  return rows[0] ? mapPgUser(rows[0]) : null;
}

export async function createSiteUser(input: {
  username: string;
  password: string;
  singleUse: boolean;
  requireEmailOtp: boolean;
  expiresInHours?: number | null;
  note?: string | null;
}): Promise<SiteAuthUserRecord> {
  const normalized = input.username.trim().toLowerCase();
  if (!/^[a-z0-9._-]{2,32}$/.test(normalized)) {
    throw new Error("Kullanıcı adı 2–32 karakter arası, yalnızca harf, rakam ve . _ - olabilir.");
  }
  if (input.password.length < 4 || input.password.length > 120) {
    throw new Error("Şifre 4–120 karakter arasında olmalıdır.");
  }

  const passwordHash = await hashUserPassword(input.password);
  const expiresAt =
    input.expiresInHours && input.expiresInHours > 0
      ? new Date(Date.now() + input.expiresInHours * 3600 * 1000).toISOString()
      : null;
  const note = input.note?.trim().slice(0, 220) || null;

  if (!hasNeonDatabase()) {
    const store = readLocalStore();
    if (store.users.some((u) => u.username.toLowerCase() === normalized)) {
      throw new Error("Bu kullanıcı adı zaten kayıtlı.");
    }
    const record: SiteAuthUserRecord = {
      id: crypto.randomUUID(),
      username: normalized,
      passwordHash,
      role: "user",
      rememberAllowed: false,
      requireEmailOtp: input.requireEmailOtp,
      singleUse: input.singleUse,
      isActive: true,
      usesCount: 0,
      usedAt: null,
      expiresAt,
      tokenVersion: 1,
      note,
      createdAt: new Date().toISOString(),
      lastLoginAt: null,
    };
    store.users.push(record);
    writeLocalStore(store);
    return record;
  }

  await ensureNeonSchema();
  const sql = getSql();
  const existing = await sql`
    SELECT id FROM site_auth_users WHERE LOWER(username) = ${normalized} LIMIT 1;
  `;
  if (existing.length > 0) {
    throw new Error("Bu kullanıcı adı zaten kayıtlı.");
  }

  const rows = await sql`
    INSERT INTO site_auth_users (
      username, password_hash, role, remember_allowed, require_email_otp, single_use, is_active, expires_at, note
    )
    VALUES (
      ${normalized},
      ${passwordHash},
      'user',
      FALSE,
      ${input.requireEmailOtp},
      ${input.singleUse},
      TRUE,
      ${expiresAt},
      ${note}
    )
    RETURNING *;
  `;
  return mapPgUser(rows[0]);
}

export async function updateSiteUser(
  userId: string,
  patch: {
    password?: string;
    isActive?: boolean;
    requireEmailOtp?: boolean;
    singleUse?: boolean;
    resetSingleUse?: boolean;
    revokeSessions?: boolean;
    expiresInHours?: number | null;
    note?: string | null;
  },
): Promise<SiteAuthUserRecord> {
  const current = await findUserById(userId);
  if (!current) throw new Error("Kullanıcı bulunamadı.");

  const nextPasswordHash = patch.password
    ? await hashUserPassword(patch.password)
    : current.passwordHash;
  const nextIsActive =
    current.role === "admin"
      ? true
      : patch.isActive !== undefined
        ? patch.isActive
        : current.isActive;
  const nextRequireOtp =
    current.role === "admin"
      ? false
      : patch.requireEmailOtp !== undefined
        ? patch.requireEmailOtp
        : current.requireEmailOtp;
  const nextSingleUse =
    current.role === "admin"
      ? false
      : patch.singleUse !== undefined
        ? patch.singleUse
        : current.singleUse;
  const nextUsedAt = patch.resetSingleUse ? null : current.usedAt;
  const nextUsesCount = patch.resetSingleUse ? 0 : current.usesCount;
  const shouldBumpVersion = Boolean(
    patch.revokeSessions || patch.password || patch.isActive === false,
  );
  const nextTokenVersion = shouldBumpVersion
    ? current.tokenVersion + 1
    : current.tokenVersion;

  let nextExpiresAt = current.expiresAt;
  if (patch.expiresInHours === null) {
    nextExpiresAt = null;
  } else if (typeof patch.expiresInHours === "number" && patch.expiresInHours > 0) {
    nextExpiresAt = new Date(Date.now() + patch.expiresInHours * 3600 * 1000).toISOString();
  }
  if (patch.resetSingleUse && nextExpiresAt && new Date(nextExpiresAt).getTime() <= Date.now()) {
    nextExpiresAt = null;
  }

  const nextNote =
    patch.note !== undefined ? patch.note?.trim().slice(0, 220) || null : current.note;

  if (!hasNeonDatabase()) {
    const store = readLocalStore();
    const target = store.users.find((u) => u.id === userId);
    if (!target) throw new Error("Kullanıcı bulunamadı.");
    target.passwordHash = nextPasswordHash;
    target.isActive = nextIsActive;
    target.requireEmailOtp = nextRequireOtp;
    target.singleUse = nextSingleUse;
    target.usedAt = nextUsedAt;
    target.usesCount = nextUsesCount;
    target.tokenVersion = nextTokenVersion;
    target.expiresAt = nextExpiresAt;
    target.note = nextNote;
    writeLocalStore(store);
    invalidateUserValidityCache(userId);
    return target;
  }

  await ensureNeonSchema();
  const sql = getSql();
  const rows = await sql`
    UPDATE site_auth_users
    SET
      password_hash = ${nextPasswordHash},
      is_active = ${nextIsActive},
      require_email_otp = ${nextRequireOtp},
      single_use = ${nextSingleUse},
      used_at = ${nextUsedAt},
      uses_count = ${nextUsesCount},
      token_version = ${nextTokenVersion},
      expires_at = ${nextExpiresAt},
      note = ${nextNote}
    WHERE id = ${userId}
    RETURNING *;
  `;
  invalidateUserValidityCache(userId);
  return mapPgUser(rows[0]);
}

export async function deleteSiteUser(userId: string): Promise<void> {
  const current = await findUserById(userId);
  if (!current) throw new Error("Kullanıcı bulunamadı.");
  if (current.role === "admin") {
    throw new Error("Ana yönetici hesabı silinemez.");
  }

  if (!hasNeonDatabase()) {
    const store = readLocalStore();
    store.users = store.users.filter((u) => u.id !== userId);
    store.otps = store.otps.filter((o) => o.userId !== userId);
    writeLocalStore(store);
    invalidateUserValidityCache(userId);
    return;
  }

  await ensureNeonSchema();
  const sql = getSql();
  await sql`DELETE FROM site_auth_users WHERE id = ${userId} AND role <> 'admin';`;
  invalidateUserValidityCache(userId);
}

export async function revokeAllNonAdminSessions(): Promise<number> {
  if (!hasNeonDatabase()) {
    const store = readLocalStore();
    let count = 0;
    for (const user of store.users) {
      if (user.role !== "admin") {
        user.tokenVersion += 1;
        count += 1;
      }
    }
    store.otps = [];
    writeLocalStore(store);
    invalidateUserValidityCache();
    return count;
  }

  await ensureNeonSchema();
  const sql = getSql();
  const rows = await sql`
    UPDATE site_auth_users
    SET token_version = token_version + 1
    WHERE role <> 'admin'
    RETURNING id;
  `;
  await sql`UPDATE site_auth_otps SET consumed_at = NOW() WHERE consumed_at IS NULL;`;
  invalidateUserValidityCache();
  return rows.length;
}

// ============================================================================
// 4 HANELİ E-POSTA DOĞRULAMA KODU (OTP) YÖNETİMİ
// ============================================================================

export async function createOtpChallenge(options: {
  userId: string;
  username: string;
}): Promise<{ challengeId: string; code: string; expiresAt: string }> {
  const challengeId = crypto.randomUUID();
  const code = generateFourDigitOtp();
  const codeHash = await hashOtpCode(challengeId, code);
  const codeEncrypted = await encryptShortSecret(code);
  const nowIso = new Date().toISOString();
  const expiresAt = new Date(Date.now() + OTP_TTL_SECONDS * 1000).toISOString();

  if (!hasNeonDatabase()) {
    const store = readLocalStore();
    // Aynı kullanıcının önceki açık kodlarını kapat
    for (const item of store.otps) {
      if (item.userId === options.userId && !item.consumedAt) {
        item.consumedAt = nowIso;
      }
    }
    store.otps.push({
      id: challengeId,
      userId: options.userId,
      username: options.username,
      codeHash,
      codeEncrypted,
      attempts: 0,
      delivery: "pending",
      expiresAt,
      consumedAt: null,
      createdAt: nowIso,
    });
    // Eski kayıtları buda
    store.otps = store.otps.slice(-30);
    writeLocalStore(store);
    return { challengeId, code, expiresAt };
  }

  await ensureNeonSchema();
  const sql = getSql();
  await sql`
    UPDATE site_auth_otps
    SET consumed_at = NOW()
    WHERE user_id = ${options.userId} AND consumed_at IS NULL;
  `;
  await sql`
    INSERT INTO site_auth_otps (id, user_id, username, code_hash, code_encrypted, attempts, delivery, expires_at)
    VALUES (${challengeId}, ${options.userId}, ${options.username}, ${codeHash}, ${codeEncrypted}, 0, 'pending', ${expiresAt});
  `;
  return { challengeId, code, expiresAt };
}

export async function updateOtpDeliveryStatus(
  challengeId: string,
  delivery: string,
): Promise<void> {
  if (!hasNeonDatabase()) {
    const store = readLocalStore();
    const row = store.otps.find((o) => o.id === challengeId);
    if (row) {
      row.delivery = delivery;
      writeLocalStore(store);
    }
    return;
  }

  await ensureNeonSchema();
  const sql = getSql();
  await sql`
    UPDATE site_auth_otps SET delivery = ${delivery} WHERE id = ${challengeId};
  `;
}

export async function verifyAndConsumeOtpChallenge(options: {
  challengeId: string;
  code: string;
}): Promise<
  | { ok: true; user: SiteAuthUserRecord }
  | { ok: false; reason: "not_found" | "expired" | "locked" | "mismatch" | "user_blocked"; remainingAttempts?: number }
> {
  const cleanedCode = options.code.replace(/\D/g, "");
  if (cleanedCode.length !== 4) {
    return { ok: false, reason: "mismatch" };
  }

  if (!hasNeonDatabase()) {
    const store = readLocalStore();
    const row = store.otps.find((o) => o.id === options.challengeId);
    if (!row || row.consumedAt) return { ok: false, reason: "not_found" };
    if (new Date(row.expiresAt).getTime() <= Date.now()) {
      row.consumedAt = new Date().toISOString();
      writeLocalStore(store);
      return { ok: false, reason: "expired" };
    }
    if (row.attempts >= OTP_MAX_ATTEMPTS) {
      return { ok: false, reason: "locked", remainingAttempts: 0 };
    }

    const actualHash = await hashOtpCode(row.id, cleanedCode);
    if (!timingSafeHexEqual(actualHash, row.codeHash)) {
      row.attempts += 1;
      if (row.attempts >= OTP_MAX_ATTEMPTS) {
        row.consumedAt = new Date().toISOString();
      }
      writeLocalStore(store);
      return {
        ok: false,
        reason: row.attempts >= OTP_MAX_ATTEMPTS ? "locked" : "mismatch",
        remainingAttempts: Math.max(0, OTP_MAX_ATTEMPTS - row.attempts),
      };
    }

    const user = store.users.find((u) => u.id === row.userId);
    if (!user || computeUserStatus(user) !== "active") {
      row.consumedAt = new Date().toISOString();
      writeLocalStore(store);
      return { ok: false, reason: "user_blocked" };
    }

    row.consumedAt = new Date().toISOString();
    row.codeEncrypted = null;
    writeLocalStore(store);
    return { ok: true, user };
  }

  await ensureNeonSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT * FROM site_auth_otps WHERE id = ${options.challengeId} LIMIT 1;
  `;
  const raw = rows[0];
  if (!raw || raw.consumed_at) return { ok: false, reason: "not_found" };

  const expiresMs = new Date(String(raw.expires_at)).getTime();
  if (expiresMs <= Date.now()) {
    await sql`UPDATE site_auth_otps SET consumed_at = NOW(), code_encrypted = NULL WHERE id = ${options.challengeId};`;
    return { ok: false, reason: "expired" };
  }

  const attempts = Number(raw.attempts ?? 0);
  if (attempts >= OTP_MAX_ATTEMPTS) {
    return { ok: false, reason: "locked", remainingAttempts: 0 };
  }

  const actualHash = await hashOtpCode(String(raw.id), cleanedCode);
  if (!timingSafeHexEqual(actualHash, String(raw.code_hash))) {
    const nextAttempts = attempts + 1;
    if (nextAttempts >= OTP_MAX_ATTEMPTS) {
      await sql`
        UPDATE site_auth_otps
        SET attempts = ${nextAttempts}, consumed_at = NOW(), code_encrypted = NULL
        WHERE id = ${options.challengeId};
      `;
      return { ok: false, reason: "locked", remainingAttempts: 0 };
    }
    await sql`
      UPDATE site_auth_otps SET attempts = ${nextAttempts} WHERE id = ${options.challengeId};
    `;
    return {
      ok: false,
      reason: "mismatch",
      remainingAttempts: OTP_MAX_ATTEMPTS - nextAttempts,
    };
  }

  const user = await findUserById(String(raw.user_id));
  if (!user || computeUserStatus(user) !== "active") {
    await sql`UPDATE site_auth_otps SET consumed_at = NOW(), code_encrypted = NULL WHERE id = ${options.challengeId};`;
    return { ok: false, reason: "user_blocked" };
  }

  // Tek seferde atomik tüketim (aynı kodun yarış durumuyla 2 kez kullanılmasını engeller)
  const consumed = await sql`
    UPDATE site_auth_otps
    SET consumed_at = NOW(), code_encrypted = NULL
    WHERE id = ${options.challengeId} AND consumed_at IS NULL
    RETURNING id;
  `;
  if (consumed.length === 0) {
    return { ok: false, reason: "not_found" };
  }

  return { ok: true, user };
}

export async function getOtpChallengeForResend(
  challengeId: string,
): Promise<{ userId: string; username: string; createdAtMs: number } | null> {
  if (!hasNeonDatabase()) {
    const store = readLocalStore();
    const row = store.otps.find((o) => o.id === challengeId && !o.consumedAt);
    if (!row) return null;
    return {
      userId: row.userId,
      username: row.username,
      createdAtMs: new Date(row.createdAt).getTime(),
    };
  }

  await ensureNeonSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT user_id, username, created_at FROM site_auth_otps
    WHERE id = ${challengeId} AND consumed_at IS NULL
    LIMIT 1;
  `;
  if (!rows[0]) return null;
  return {
    userId: String(rows[0].user_id),
    username: String(rows[0].username),
    createdAtMs: new Date(String(rows[0].created_at)).getTime(),
  };
}

/**
 * Yalnızca admin /ayarlar panelinde gösterilmek üzere aktif 4 haneli kodları döner.
 */
export async function listActiveOtpPreviews(): Promise<ActiveOtpPreview[]> {
  const now = Date.now();
  const results: ActiveOtpPreview[] = [];

  if (!hasNeonDatabase()) {
    const store = readLocalStore();
    for (const row of store.otps) {
      if (row.consumedAt) continue;
      if (new Date(row.expiresAt).getTime() <= now) continue;
      const code = await decryptShortSecret(row.codeEncrypted);
      if (!code) continue;
      results.push({
        challengeId: row.id,
        username: row.username,
        code,
        expiresAt: row.expiresAt,
        delivery: row.delivery,
        createdAt: row.createdAt,
      });
    }
    return results.reverse();
  }

  await ensureNeonSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT id, username, code_encrypted, delivery, expires_at, created_at
    FROM site_auth_otps
    WHERE consumed_at IS NULL AND expires_at > NOW()
    ORDER BY created_at DESC
    LIMIT 10;
  `;
  for (const row of rows) {
    const code = await decryptShortSecret(row.code_encrypted ? String(row.code_encrypted) : null);
    if (!code) continue;
    results.push({
      challengeId: String(row.id),
      username: String(row.username),
      code,
      expiresAt:
        row.expires_at instanceof Date ? row.expires_at.toISOString() : String(row.expires_at),
      delivery: String(row.delivery ?? "pending"),
      createdAt:
        row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    });
  }
  return results;
}

// ============================================================================
// GİRİŞ DENETİM GÜNLÜĞÜ (AUDIT LOG)
// ============================================================================

export async function recordAuthAuditEvent(options: {
  username: string;
  eventType: string;
  ipSummary: string;
  detail?: string;
}): Promise<void> {
  const username = options.username.trim().slice(0, 64) || "bilinmiyor";
  const detail = options.detail?.trim().slice(0, 220) || null;

  try {
    if (!hasNeonDatabase()) {
      const store = readLocalStore();
      store.audits.unshift({
        id: crypto.randomUUID(),
        username,
        eventType: options.eventType,
        ipSummary: options.ipSummary.slice(0, 64),
        detail,
        createdAt: new Date().toISOString(),
      });
      store.audits = store.audits.slice(0, 80);
      writeLocalStore(store);
      return;
    }

    await ensureNeonSchema();
    const sql = getSql();
    await sql`
      INSERT INTO site_auth_audit (username, event_type, ip_summary, detail)
      VALUES (${username}, ${options.eventType}, ${options.ipSummary.slice(0, 64)}, ${detail});
    `;
  } catch {
    // Günlük yazımı giriş akışını kesintiye uğratmaz
  }
}

export async function listRecentAuthAudits(limit = 25): Promise<SiteAuthAuditRecord[]> {
  const safeLimit = Math.max(1, Math.min(100, limit));

  if (!hasNeonDatabase()) {
    return readLocalStore().audits.slice(0, safeLimit);
  }

  await ensureNeonSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT id, username, event_type, ip_summary, detail, created_at
    FROM site_auth_audit
    ORDER BY created_at DESC
    LIMIT ${safeLimit};
  `;
  return rows.map((row) => ({
    id: String(row.id),
    username: String(row.username),
    eventType: String(row.event_type),
    ipSummary: String(row.ip_summary),
    detail: row.detail ? String(row.detail) : null,
    createdAt:
      row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  }));
}
