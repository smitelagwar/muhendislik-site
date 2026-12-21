// ============================================================================
// SİTE GENELİ OTURUM — KRİPTOGRAFİK İMZA VE DOĞRULAMA (WEB CRYPTO + JOSE)
// ============================================================================

import { SignJWT, jwtVerify } from "jose";
import {
  SITE_SESSION_REMEMBER_SECONDS,
  SITE_SESSION_SHORT_SECONDS,
  TOUR_GUEST_MAX_AGE_SECONDS,
  TOUR_GUEST_MAX_SESSIONS,
  TOUR_INVITE_GATE_MAX_AGE_SECONDS,
} from "./constants";

export interface SiteSessionPayload {
  username: string;
  remember: boolean;
  iat: number;
  exp: number;
}

export interface TourGuestPayload {
  sessionIds: string[];
  iat: number;
  exp: number;
}

// Varsayılan kullanıcı adı ve şifre için tuzlanmış SHA-256 özetleri (düz metin saklanmaz)
const DEFAULT_USER_DIGEST_HEX =
  "c159ed0faebb014db46408b08bfb6c612fb1344da6edb897cc17297d4ac07ab2";
const DEFAULT_PASS_DIGEST_HEX =
  "17eeec1e2c5622f8e4d18a35d6df16436fbe14eb0886619ed7d34958f5353301";
const USER_DIGEST_DOMAIN = "insa-site-auth-user-2026:";
const PASS_DIGEST_DOMAIN = "insa-site-auth-salt-2026:";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function resolveSigningSecretRaw(): string {
  const candidates = [
    process.env.SITE_AUTH_SECRET,
    process.env.SESSION_SECRET,
    process.env.BELGE_SHARE_SECRET,
    process.env.BELGE_ACCOUNT_PROFILE_KEY,
  ];
  for (const candidate of candidates) {
    const trimmed = candidate?.trim();
    if (trimmed && trimmed.length >= 16) {
      return `insa-site-auth-v1:${trimmed}`;
    }
  }
  return "insa-site-auth-v1:local-fallback-signing-key-muhendis-mimar-portali-2026";
}

function getSigningKeyBytes(): Uint8Array {
  return new TextEncoder().encode(resolveSigningSecretRaw());
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Kullanıcı adı ve şifreyi zamanlama saldırılarına karşı sabit süreli doğrular.
 * Ortam değişkeni verilmezse varsayılan portal bilgilerini kabul eder.
 */
export async function verifySiteCredentials(
  usernameInput: string,
  passwordInput: string,
): Promise<{ valid: boolean; canonicalUsername: string }> {
  const normalizedUser = usernameInput.trim().toLowerCase();
  const normalizedPassword = passwordInput;

  const configuredUsername = process.env.SITE_AUTH_USERNAME?.trim().toLowerCase();
  const expectedUserDigest = configuredUsername
    ? await sha256Hex(`${USER_DIGEST_DOMAIN}${configuredUsername}`)
    : DEFAULT_USER_DIGEST_HEX;

  const actualUserDigest = await sha256Hex(`${USER_DIGEST_DOMAIN}${normalizedUser}`);

  const configuredPasswordPlain = process.env.SITE_AUTH_PASSWORD;
  const configuredPasswordSha256 = process.env.SITE_AUTH_PASSWORD_SHA256?.trim().toLowerCase();

  let expectedPassDigest: string;
  let actualPassDigest: string;

  if (configuredPasswordPlain && configuredPasswordPlain.length > 0) {
    expectedPassDigest = await sha256Hex(`${PASS_DIGEST_DOMAIN}${configuredPasswordPlain}`);
    actualPassDigest = await sha256Hex(`${PASS_DIGEST_DOMAIN}${normalizedPassword}`);
  } else if (configuredPasswordSha256 && /^[a-f0-9]{64}$/.test(configuredPasswordSha256)) {
    expectedPassDigest = configuredPasswordSha256;
    actualPassDigest = await sha256Hex(normalizedPassword);
  } else {
    expectedPassDigest = DEFAULT_PASS_DIGEST_HEX;
    actualPassDigest = await sha256Hex(`${PASS_DIGEST_DOMAIN}${normalizedPassword}`);
  }

  const userOk = timingSafeHexEqual(actualUserDigest, expectedUserDigest);
  const passOk = timingSafeHexEqual(actualPassDigest, expectedPassDigest);

  return {
    valid: userOk && passOk,
    canonicalUsername: configuredUsername || "admin",
  };
}

export async function signSiteSessionToken(options: {
  username: string;
  remember: boolean;
}): Promise<string> {
  const maxAge = options.remember
    ? SITE_SESSION_REMEMBER_SECONDS
    : SITE_SESSION_SHORT_SECONDS;

  return new SignJWT({
    typ: "site_admin",
    rem: options.remember,
    ver: 1,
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
    if (payload.typ !== "site_admin" || typeof payload.sub !== "string" || !payload.sub) {
      return null;
    }
    return {
      username: payload.sub,
      remember: Boolean(payload.rem),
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
