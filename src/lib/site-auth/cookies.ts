// ============================================================================
// SİTE GENELİ OTURUM — SAF ÇEREZ VE İSTEK YARDIMCILARI (PROXY UYUMLU)
// Bu dosya fs/bcrypt/DB içermez; src/proxy.ts güvenle import edebilir.
// ============================================================================

import type { NextResponse } from "next/server";
import {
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
  verifyTourGuestToken,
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

export function summarizeUserAgent(request: Request): string {
  const ua = request.headers.get("user-agent") || "";
  if (!ua) return "Bilinmeyen tarayıcı";
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /Chrome\//.test(ua)
      ? "Chrome"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Safari\//.test(ua)
          ? "Safari"
          : "Tarayıcı";
  const os = /Windows/.test(ua)
    ? "Windows"
    : /Android/.test(ua)
      ? "Android"
      : /iPhone|iPad/.test(ua)
        ? "iOS"
        : /Mac OS/.test(ua)
          ? "macOS"
          : /Linux/.test(ua)
            ? "Linux"
            : "Cihaz";
  return `${browser} / ${os}`;
}

export function maskIpForAudit(ip: string): string {
  const trimmed = ip.trim();
  if (trimmed.includes(".")) {
    const parts = trimmed.split(".");
    if (parts.length === 4) return `${parts[0]}.${parts[1]}.*.*`;
  }
  if (trimmed.includes(":")) {
    const parts = trimmed.split(":");
    return `${parts.slice(0, 2).join(":")}::*`;
  }
  return trimmed || "yerel";
}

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

/**
 * Oturum çerezini ayarlar.
 * ephemeral=true olduğunda Max-Age ASLA yazılmaz (tarayıcı kapanınca otomatik silinir).
 */
export function setSiteSessionCookie(
  response: NextResponse,
  request: Request,
  token: string,
  options: { remember: boolean; ephemeral: boolean },
): void {
  const persistent = !options.ephemeral && options.remember;
  response.cookies.set(SITE_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isHttpsRequest(request),
    sameSite: "lax",
    path: "/",
    ...(persistent ? { maxAge: SITE_SESSION_REMEMBER_SECONDS } : {}),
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
