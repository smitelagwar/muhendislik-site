// ============================================================================
// NEXT.JS 16 PROXY — SİTE GENELİ GİRİŞ KAPISI VE SINIRLI MİSAFİR ERİŞİMİ
// ============================================================================

import { NextResponse, type NextRequest } from "next/server";
import {
  SITE_SESSION_COOKIE,
  SITE_SESSION_REFRESH_THRESHOLD_SECONDS,
  TOUR_GUEST_COOKIE,
  TOUR_INVITE_GATE_COOKIE,
} from "@/lib/site-auth/constants";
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
import {
  setSiteSessionCookie,
  setTourInviteGateCookie,
} from "@/lib/site-auth/server";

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

  // 1. Yönetici oturum çerezini kriptografik olarak doğrula
  const rawSession = request.cookies.get(SITE_SESSION_COOKIE)?.value;
  const session = await verifySiteSessionToken(rawSession);

  if (session) {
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

    // "Bu cihazı hatırla" oturumunu 7 günden eskiyse kayar süreyle otomatik yenile
    const nowSeconds = Math.floor(Date.now() / 1000);
    if (
      session.remember &&
      session.iat > 0 &&
      nowSeconds - session.iat >= SITE_SESSION_REFRESH_THRESHOLD_SECONDS &&
      !pathname.startsWith("/api/")
    ) {
      const refreshed = await signSiteSessionToken({
        username: session.username,
        remember: true,
      });
      setSiteSessionCookie(response, request, refreshed, true);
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
    return NextResponse.json(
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
  }

  const loginUrl = buildLoginRedirectUrl(pathname, search);
  const redirectResponse = NextResponse.redirect(
    new URL(loginUrl, request.url),
    307,
  );
  redirectResponse.headers.set("Cache-Control", "private, no-store");
  appendVaryCookie(redirectResponse);
  return redirectResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|icon\\.svg).*)",
  ],
};
