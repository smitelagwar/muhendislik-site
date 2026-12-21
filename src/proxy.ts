// ============================================================================
// NEXT.JS 16 PROXY — SİTE GENELİ GİRİŞ KAPISI, ROL KORUMASI VE MİSAFİR ERİŞİMİ
// Yalnızca saf Web Crypto / JWT + çerez yardımcıları kullanılır (sıfır DB/fs).
// ============================================================================

import { NextResponse, type NextRequest } from "next/server";
import {
  SITE_SESSION_COOKIE,
  SITE_SESSION_REFRESH_THRESHOLD_SECONDS,
  TOUR_GUEST_COOKIE,
  TOUR_INVITE_GATE_COOKIE,
} from "@/lib/site-auth/constants";
import {
  clearSiteSessionCookie,
  setSiteSessionCookie,
  setTourInviteGateCookie,
} from "@/lib/site-auth/cookies";
import {
  signSiteSessionToken,
  signTourInviteGateToken,
  verifySiteSessionToken,
  verifyTourGuestToken,
  verifyTourInviteGateToken,
} from "@/lib/site-auth/crypto";
import {
  buildLoginRedirectUrl,
  evaluateGuestAccess,
  sanitizeNextPath,
} from "@/lib/site-auth/policy";

function appendVaryCookie(response: NextResponse): void {
  const current = response.headers.get("Vary");
  if (!current) {
    response.headers.set("Vary", "Cookie");
    return;
  }
  const parts = current.split(",").map((part) => part.trim().toLowerCase());
  if (!parts.includes("cookie")) {
    response.headers.set("Vary", `${current}, Cookie`);
  }
}

export async function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;

  // 1. Oturum çerezini kriptografik olarak doğrula
  const rawSession = request.cookies.get(SITE_SESSION_COOKIE)?.value;
  const session = await verifySiteSessionToken(rawSession);

  if (session) {
    // Yalnızca admin rolü /ayarlar ve /api/site-auth/admin/* yollarına girebilir
    if (pathname === "/ayarlar" || pathname.startsWith("/ayarlar/")) {
      if (session.role !== "admin") {
        const homeRedirect = NextResponse.redirect(new URL("/", request.url), 307);
        homeRedirect.headers.set("Cache-Control", "private, no-store");
        appendVaryCookie(homeRedirect);
        return homeRedirect;
      }
    }
    if (pathname.startsWith("/api/site-auth/admin")) {
      if (session.role !== "admin") {
        return NextResponse.json(
          { error: "Bu işlem için yönetici yetkisi gereklidir.", code: "ADMIN_REQUIRED" },
          { status: 403, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } },
        );
      }
    }

    // Zaten giriş yapmış kullanıcı /giris veya /kayit sayfasına giderse hedefe yönlendir
    if (pathname === "/giris" || pathname === "/kayit") {
      const target = sanitizeNextPath(searchParams.get("next"));
      const redirectResponse = NextResponse.redirect(
        new URL(target, request.url),
        307,
      );
      redirectResponse.headers.set("Cache-Control", "private, no-store");
      appendVaryCookie(redirectResponse);
      return redirectResponse;
    }

    const response = NextResponse.next();
    appendVaryCookie(response);

    // Yalnızca admin kalıcı oturumu ("remember: true") 7 günden eskiyse kayar yenilenir.
    // Geçici (ephemeral) kullanıcı oturumları ASLA uzatılmaz.
    const nowSeconds = Math.floor(Date.now() / 1000);
    if (
      session.role === "admin" &&
      session.remember &&
      !session.ephemeral &&
      session.iat > 0 &&
      nowSeconds - session.iat >= SITE_SESSION_REFRESH_THRESHOLD_SECONDS &&
      !pathname.startsWith("/api/")
    ) {
      const refreshed = await signSiteSessionToken({
        userId: session.userId,
        username: session.username,
        role: "admin",
        remember: true,
        ephemeral: false,
        singleUse: false,
        tokenVersion: session.tokenVersion,
        tabKey: null,
      });
      setSiteSessionCookie(response, request, refreshed, {
        remember: true,
        ephemeral: false,
      });
    }

    return response;
  }

  // 2. Oturumsuz ziyaretçi: kayıt sayfasını doğrudan girişe yönlendir
  if (pathname === "/kayit") {
    const redirectResponse = NextResponse.redirect(
      new URL("/giris", request.url),
      307,
    );
    redirectResponse.headers.set("Cache-Control", "private, no-store");
    appendVaryCookie(redirectResponse);
    return redirectResponse;
  }

  // 3. Sınırlı misafir erişim politikasını değerlendir (paylaşım & sanal tur daveti)
  const [hasTourInviteGate, tourGuest] = await Promise.all([
    verifyTourInviteGateToken(request.cookies.get(TOUR_INVITE_GATE_COOKIE)?.value),
    verifyTourGuestToken(request.cookies.get(TOUR_GUEST_COOKIE)?.value),
  ]);

  const decision = evaluateGuestAccess({
    pathname,
    searchParams,
    method: request.method,
    hasTourInviteGate,
    tourGuestSessionIds: tourGuest?.sessionIds ?? [],
  });

  if (decision.action === "allow") {
    const response = NextResponse.next();
    if (decision.issueTourInviteGate) {
      const gateToken = await signTourInviteGateToken();
      setTourInviteGateCookie(response, request, gateToken);
    }
    if (
      pathname === "/giris" ||
      pathname.startsWith("/p/") ||
      pathname.startsWith("/b/") ||
      pathname.startsWith("/sanal-tur/")
    ) {
      response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
      appendVaryCookie(response);
    }
    return response;
  }

  if (decision.action === "deny_api") {
    const res = NextResponse.json(
      {
        error: "Bu kaynak için oturum açmanız gerekiyor.",
        code: "SITE_AUTH_REQUIRED",
      },
      {
        status: 401,
        headers: {
          "Cache-Control": "private, no-store",
          Vary: "Cookie",
        },
      },
    );
    if (rawSession) clearSiteSessionCookie(res, request);
    return res;
  }

  const loginUrl = buildLoginRedirectUrl(pathname, search);
  const redirectResponse = NextResponse.redirect(
    new URL(loginUrl, request.url),
    307,
  );
  redirectResponse.headers.set("Cache-Control", "private, no-store");
  appendVaryCookie(redirectResponse);
  if (rawSession) clearSiteSessionCookie(redirectResponse, request);
  return redirectResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|icon\\.svg).*)",
  ],
};
