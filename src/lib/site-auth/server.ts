// ============================================================================
// SİTE GENELİ OTURUM — SUNUCU ÇEREZ, RATE LIMIT VE CSRF YARDIMCILARI
// ============================================================================

import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import {
  SITE_LOGIN_RATE_LIMIT_MAX_FAILURES,
  SITE_LOGIN_RATE_LIMIT_WINDOW_MS,
  SITE_SESSION_COOKIE,
  SITE_SESSION_REMEMBER_SECONDS,
  TOUR_GUEST_COOKIE,
  TOUR_GUEST_MAX_AGE_SECONDS,
  TOUR_INVITE_GATE_COOKIE,
  TOUR_INVITE_GATE_MAX_AGE_SECONDS,
} from "./constants";
import {
  normalizeTourSessionIds,
  signTourGuestToken,
  verifySiteSessionToken,
  verifyTourGuestToken,
  type SiteSessionPayload,
  type TourGuestPayload,
} from "./crypto";

export function isHttpsRequest(request: Request): boolean {
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedProto) {
    return forwardedProto.split(",")[0].trim().toLowerCase() === "https";
  }
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return process.env.NODE_ENV === "production";
  }
}

export function extractRequestIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}

/**
 * Same-Origin doğrulaması (CSRF koruması).
 */
export function isSameOriginRequest(request: Request): boolean {
  const host = (
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    ""
  )
    .split(",")[0]
    .trim()
    .toLowerCase();

  if (!host) return true;

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).host.toLowerCase() === host;
    } catch {
      return false;
    }
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).host.toLowerCase() === host;
    } catch {
      return false;
    }
  }

  return true;
}

export function setSiteSessionCookie(
  response: NextResponse,
  request: Request,
  token: string,
  remember: boolean,
): void {
  response.cookies.set(SITE_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isHttpsRequest(request),
    sameSite: "lax",
    path: "/",
    ...(remember ? { maxAge: SITE_SESSION_REMEMBER_SECONDS } : {}),
  });
}

export function clearSiteSessionCookie(
  response: NextResponse,
  request: Request,
): void {
  response.cookies.set(SITE_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: isHttpsRequest(request),
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function setTourInviteGateCookie(
  response: NextResponse,
  request: Request,
  token: string,
): void {
  response.cookies.set(TOUR_INVITE_GATE_COOKIE, token, {
    httpOnly: true,
    secure: isHttpsRequest(request),
    sameSite: "lax",
    path: "/",
    maxAge: TOUR_INVITE_GATE_MAX_AGE_SECONDS,
  });
}

export async function appendTourGuestSessionCookie(
  response: Response | NextResponse,
  request: Request,
  existingCookieValue: string | undefined,
  joinedSessionId: string,
): Promise<void> {
  const existing = await verifyTourGuestToken(existingCookieValue);
  const merged = normalizeTourSessionIds([
    ...(existing?.sessionIds ?? []),
    joinedSessionId,
  ]);
  if (merged.length === 0) return;

  const signed = await signTourGuestToken(merged);
  const securePart = isHttpsRequest(request) ? "; Secure" : "";
  const cookieHeader = `${TOUR_GUEST_COOKIE}=${signed}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${TOUR_GUEST_MAX_AGE_SECONDS}${securePart}`;
  response.headers.append("Set-Cookie", cookieHeader);
}

export async function getSiteSession(): Promise<SiteSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SITE_SESSION_COOKIE)?.value;
  return verifySiteSessionToken(token);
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
