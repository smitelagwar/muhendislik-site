// ============================================================================
// GET /api/site-auth/oturum — AKTİF OTURUM, ROL VE ANLIK İPTAL DOĞRULAMASI
// ============================================================================

import { NextResponse, type NextRequest } from "next/server";
import { SITE_SESSION_COOKIE } from "@/lib/site-auth/constants";
import {
  clearSiteSessionCookie,
  getSiteSession,
  getTourGuestSession,
} from "@/lib/site-auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
};

export async function GET(request: NextRequest) {
  const session = await getSiteSession();
  if (session) {
    return NextResponse.json(
      {
        authenticated: true,
        user: {
          id: session.userId,
          username: session.username,
          role: session.role,
        },
        remember: session.remember,
        ephemeral: session.ephemeral,
        singleUse: session.singleUse,
        tabKey: session.tabKey,
      },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  }

  const tourGuest = await getTourGuestSession();
  const response = NextResponse.json(
    {
      authenticated: false,
      guestTourCount: tourGuest?.sessionIds.length ?? 0,
    },
    { status: 200, headers: NO_STORE_HEADERS },
  );

  // Çerez varsa ama yönetici tarafından iptal edilmiş/silinmişse hemen temizle
  if (request.cookies.has(SITE_SESSION_COOKIE)) {
    clearSiteSessionCookie(response, request);
  }

  return response;
}
