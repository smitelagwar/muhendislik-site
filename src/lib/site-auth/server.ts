// ============================================================================
// SİTE GENELİ OTURUM — SUNUCU OTURUM DOĞRULAMA VE HIZ SINIRI YARDIMCILARI
// ============================================================================

import { cookies } from "next/headers";
import {
  SITE_LOGIN_RATE_LIMIT_MAX_FAILURES,
  SITE_LOGIN_RATE_LIMIT_WINDOW_MS,
  SITE_SESSION_COOKIE,
  TOUR_GUEST_COOKIE,
} from "./constants";
import {
  verifySiteSessionToken,
  verifyTourGuestToken,
  type SiteSessionPayload,
  type TourGuestPayload,
} from "./crypto";
import { isSessionTokenVersionValid } from "./store";

export {
  appendTourGuestSessionCookie,
  clearSiteSessionCookie,
  extractRequestIp,
  isHttpsRequest,
  isSameOriginRequest,
  maskIpForAudit,
  setSiteSessionCookie,
  setTourInviteGateCookie,
  summarizeUserAgent,
} from "./cookies";

export async function getSiteSession(): Promise<SiteSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SITE_SESSION_COOKIE)?.value;
  const session = await verifySiteSessionToken(token);
  if (!session) return null;

  if (session.role !== "admin") {
    const valid = await isSessionTokenVersionValid(
      session.userId,
      session.tokenVersion,
    );
    if (!valid) return null;
  }

  return session;
}

export async function requireAdminSiteSession(): Promise<SiteSessionPayload | null> {
  const session = await getSiteSession();
  if (!session || session.role !== "admin") return null;
  return session;
}

export async function getTourGuestSession(): Promise<TourGuestPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(TOUR_GUEST_COOKIE)?.value;
  return verifyTourGuestToken(token);
}

// ============================================================================
// HAFİF KAYAR PENCERE HIZ SINIRI (BRUTE-FORCE KORUMASI)
// ============================================================================

const failureBuckets = new Map<string, number[]>();
const MAX_TRACKED_IPS = 2000;

function pruneBuckets(now: number): void {
  const cutoff = now - SITE_LOGIN_RATE_LIMIT_WINDOW_MS;
  for (const [key, timestamps] of failureBuckets.entries()) {
    const fresh = timestamps.filter((t) => t > cutoff);
    if (fresh.length === 0) {
      failureBuckets.delete(key);
    } else {
      failureBuckets.set(key, fresh);
    }
  }
  if (failureBuckets.size > MAX_TRACKED_IPS) {
    const excess = failureBuckets.size - MAX_TRACKED_IPS;
    let removed = 0;
    for (const key of failureBuckets.keys()) {
      failureBuckets.delete(key);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

export function checkSiteLoginRateLimit(ip: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const cutoff = now - SITE_LOGIN_RATE_LIMIT_WINDOW_MS;
  const recent = (failureBuckets.get(ip) ?? []).filter((t) => t > cutoff);
  if (recent.length >= SITE_LOGIN_RATE_LIMIT_MAX_FAILURES) {
    const oldest = recent[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + SITE_LOGIN_RATE_LIMIT_WINDOW_MS - now) / 1000),
    );
    return { allowed: false, retryAfterSeconds };
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordSiteLoginFailure(ip: string): void {
  const now = Date.now();
  if (failureBuckets.size > 500) pruneBuckets(now);
  const cutoff = now - SITE_LOGIN_RATE_LIMIT_WINDOW_MS;
  const recent = (failureBuckets.get(ip) ?? []).filter((t) => t > cutoff);
  recent.push(now);
  failureBuckets.set(ip, recent);
}

export function clearSiteLoginFailures(ip: string): void {
  failureBuckets.delete(ip);
}
