// ============================================================================
// POST /api/site-auth/cikis — SİTE GENELİ ÇIKIŞ ENDPOINTİ
// ============================================================================

import { NextResponse } from "next/server";
import { DOKUMANTASYON_CONFIG } from "@/lib/dokumantasyon/config";
import {
  clearSiteSessionCookie,
  isHttpsRequest,
  isSameOriginRequest,
} from "@/lib/site-auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
};

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "İstek kaynağı doğrulanamadı." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const response = NextResponse.json(
    { success: true },
    { status: 200, headers: NO_STORE_HEADERS },
  );

  clearSiteSessionCookie(response, request);

  // Eski dokümantasyon oturum çerezi varsa onu da temizle
  response.cookies.set(DOKUMANTASYON_CONFIG.SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: isHttpsRequest(request),
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });

  return response;
}
