// ============================================================================
// GET /api/site-auth/oturum — AKTİF OTURUM DURUMU
// ============================================================================

import { NextResponse } from "next/server";
import { getSiteSession, getTourGuestSession } from "@/lib/site-auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
};

export async function GET() {
  const session = await getSiteSession();
  if (session) {
    return NextResponse.json(
      {
        authenticated: true,
        user: { username: session.username },
        remember: session.remember,
      },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  }

  const tourGuest = await getTourGuestSession();
  return NextResponse.json(
    {
      authenticated: false,
      guestTourCount: tourGuest?.sessionIds.length ?? 0,
    },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}
