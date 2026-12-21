// ============================================================================
// SİTE GENELİ OTURUM — KRİPTOGRAFİK İMZA, ŞİFRELEME VE DOĞRULAMA
// ============================================================================

import { SignJWT, jwtVerify } from "jose";
import {
  SITE_SESSION_EPHEMERAL_SECONDS,
  SITE_SESSION_REMEMBER_SECONDS,
  SITE_SESSION_SHORT_SECONDS,
  TOUR_GUEST_MAX_AGE_SECONDS,
  TOUR_GUEST_MAX_SESSIONS,
  TOUR_INVITE_GATE_MAX_AGE_SECONDS,
} from "./constants";

export type SiteAuthRole = "admin" | "user";

export interface SiteSessionPayload {
  userId: string;
  username: string;
  role: SiteAuthRole;
  remember: boolean;
  ephemeral: boolean;
  singleUse: boolean;
  tokenVersion: number;
  tabKey: string | null;
  iat: number;
  exp: number;
}

export interface TourGuestPayload {
  sessionIds: string[];
  iat: number;
  exp: number;
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function resolveSigningSecretRaw(): string {
  const candidates = [
    process.env.SITE_AUTH_SECRET,
    process.env.SESSION_SECRET,
    process.env.BELGE_SHARE_SECRET,
    process.env.BELGE_ACCOUNT_PROFILE_KEY,
  ];
  for (const candidate of candidates) {
    const trimmed = candidate?.trim();
    if (trimmed && trimmed.length >= 16) {
      return `insa-site-auth-v2:${trimmed}`;
    }
  }
  return "insa-site-auth-v2:local-fallback-signing-key-muhendis-mimar-portali-2026";
}

function getSigningKeyBytes(): Uint8Array {
  return new TextEncoder().encode(resolveSigningSecretRaw());
}

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

export function timingSafeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function randomHex(bytesLength = 16): string {
  const bytes = new Uint8Array(bytesLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Kriptografik rastgele 4 haneli doğrulama kodu üretir (1000–9999).
 */
export function generateFourDigitOtp(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  const num = 1000 + (arr[0] % 9000);
  return String(num);
}

/**
 * 4 haneli kodu sabit süreli doğrulamak için challengeId'ye bağlı SHA-256 özeti.
 */
export async function hashOtpCode(challengeId: string, code: string): Promise<string> {
  return sha256Hex(`otp:${challengeId}:${code.trim()}:${resolveSigningSecretRaw()}`);
}

/**
 * Kısa ömürlü OTP önizlemesini AES-GCM ile şifreler (yalnız admin paneli okur).
 */
async function getAesKey(): Promise<CryptoKey> {
  const raw = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`aes:${resolveSigningSecretRaw()}`),
  );
  return crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, [
    "encrypt",
    "decrypt",
  ]);
}

export async function encryptShortSecret(plain: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await getAesKey();
  const cipherBuf = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(plain),
  );
  const ivHex = Array.from(iv, (b) => b.toString(16).padStart(2, "0")).join("");
  const cipherHex = Array.from(new Uint8Array(cipherBuf), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  return `${ivHex}.${cipherHex}`;
}

export async function decryptShortSecret(encoded: string | null | undefined): Promise<string | null> {
  if (!encoded || !encoded.includes(".")) return null;
  try {
    const [ivHex, cipherHex] = encoded.split(".");
    if (!ivHex || !cipherHex || ivHex.length !== 24) return null;
    const iv = new Uint8Array(
      ivHex.match(/.{2}/g)!.map((h) => Number.parseInt(h, 16)),
    );
    const cipher = new Uint8Array(
      cipherHex.match(/.{2}/g)!.map((h) => Number.parseInt(h, 16)),
    );
    const key = await getAesKey();
    const plainBuf = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, cipher);
    return new TextDecoder().decode(plainBuf);
  } catch {
    return null;
  }
}

export async function signSiteSessionToken(options: {
  userId: string;
  username: string;
  role: SiteAuthRole;
  remember: boolean;
  ephemeral: boolean;
  singleUse?: boolean;
  tokenVersion: number;
  tabKey?: string | null;
}): Promise<string> {
  const maxAge = options.ephemeral
    ? SITE_SESSION_EPHEMERAL_SECONDS
    : options.remember
      ? SITE_SESSION_REMEMBER_SECONDS
      : SITE_SESSION_SHORT_SECONDS;

  return new SignJWT({
    typ: "site_session",
    uid: options.userId,
    rol: options.role,
    rem: !options.ephemeral && options.remember,
    eph: options.ephemeral,
    su: Boolean(options.singleUse),
    ver: options.tokenVersion,
    tk: options.tabKey ?? null,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(options.username)
    .setJti(crypto.randomUUID())
    .setIssuedAt()
    .setExpirationTime(`${maxAge}s`)
    .sign(getSigningKeyBytes());
}

export async function verifySiteSessionToken(
  token: string | undefined | null,
): Promise<SiteSessionPayload | null> {
  if (!token || token.length < 20) return null;
  try {
    const { payload } = await jwtVerify(token, getSigningKeyBytes(), {
      algorithms: ["HS256"],
    });
    const typ = payload.typ;
    if (
      (typ !== "site_session" && typ !== "site_admin") ||
      typeof payload.sub !== "string" ||
      !payload.sub
    ) {
      return null;
    }

    // Eski v1 "site_admin" çerezleriyle geriye dönük tam uyumluluk
    if (typ === "site_admin") {
      return {
        userId: "legacy-admin",
        username: payload.sub,
        role: "admin",
        remember: Boolean(payload.rem),
        ephemeral: false,
        singleUse: false,
        tokenVersion: typeof payload.ver === "number" ? payload.ver : 1,
        tabKey: null,
        iat: typeof payload.iat === "number" ? payload.iat : 0,
        exp: typeof payload.exp === "number" ? payload.exp : 0,
      };
    }

    const role: SiteAuthRole = payload.rol === "admin" ? "admin" : "user";
    return {
      userId: typeof payload.uid === "string" && payload.uid ? payload.uid : "unknown",
      username: payload.sub,
      role,
      remember: Boolean(payload.rem) && !payload.eph,
      ephemeral: Boolean(payload.eph),
      singleUse: Boolean(payload.su),
      tokenVersion: typeof payload.ver === "number" ? payload.ver : 1,
      tabKey: typeof payload.tk === "string" ? payload.tk : null,
      iat: typeof payload.iat === "number" ? payload.iat : 0,
      exp: typeof payload.exp === "number" ? payload.exp : 0,
    };
  } catch {
    return null;
  }
}

export function normalizeTourSessionIds(ids: Iterable<string>): string[] {
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const raw of ids) {
    const trimmed = raw.trim();
    if (!UUID_PATTERN.test(trimmed)) continue;
    const lower = trimmed.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    unique.push(lower);
  }
  return unique.slice(-TOUR_GUEST_MAX_SESSIONS);
}

export async function signTourGuestToken(sessionIds: string[]): Promise<string> {
  const normalized = normalizeTourSessionIds(sessionIds);
  return new SignJWT({
    typ: "tour_guest",
    sids: normalized,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setJti(crypto.randomUUID())
    .setIssuedAt()
    .setExpirationTime(`${TOUR_GUEST_MAX_AGE_SECONDS}s`)
    .sign(getSigningKeyBytes());
}

export async function verifyTourGuestToken(
  token: string | undefined | null,
): Promise<TourGuestPayload | null> {
  if (!token || token.length < 20) return null;
  try {
    const { payload } = await jwtVerify(token, getSigningKeyBytes(), {
      algorithms: ["HS256"],
    });
    if (payload.typ !== "tour_guest" || !Array.isArray(payload.sids)) {
      return null;
    }
    const sessionIds = normalizeTourSessionIds(
      payload.sids.filter((item): item is string => typeof item === "string"),
    );
    if (sessionIds.length === 0) return null;
    return {
      sessionIds,
      iat: typeof payload.iat === "number" ? payload.iat : 0,
      exp: typeof payload.exp === "number" ? payload.exp : 0,
    };
  } catch {
    return null;
  }
}

export async function signTourInviteGateToken(): Promise<string> {
  return new SignJWT({
    typ: "tour_invite_gate",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setJti(crypto.randomUUID())
    .setIssuedAt()
    .setExpirationTime(`${TOUR_INVITE_GATE_MAX_AGE_SECONDS}s`)
    .sign(getSigningKeyBytes());
}

export async function verifyTourInviteGateToken(
  token: string | undefined | null,
): Promise<boolean> {
  if (!token || token.length < 20) return false;
  try {
    const { payload } = await jwtVerify(token, getSigningKeyBytes(), {
      algorithms: ["HS256"],
    });
    return payload.typ === "tour_invite_gate";
  } catch {
    return false;
  }
}

export function maskEmailAddress(email: string): string {
  const trimmed = email.trim();
  const [local, domain] = trimmed.split("@");
  if (!local || !domain) return "***";
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}***@${domain}`;
}
