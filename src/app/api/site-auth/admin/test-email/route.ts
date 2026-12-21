// ============================================================================
// POST /api/site-auth/admin/test-email — TEST E-POSTASI GÖNDER
// ============================================================================

import { NextResponse } from "next/server";
import { sendTestSecurityEmail } from "@/lib/site-auth/email";
import {
  isSameOriginRequest,
  requireAdminSiteSession,
} from "@/lib/site-auth/server";
import { getSiteAuthSettings } from "@/lib/site-auth/store";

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

  const admin = await requireAdminSiteSession();
  if (!admin) {
    return NextResponse.json(
      { error: "Yönetici yetkisi gereklidir." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const settings = await getSiteAuthSettings();
  const result = await sendTestSecurityEmail(settings.alertEmail);

  if (!result.sent) {
    return NextResponse.json(
      {
        success: false,
        provider: result.provider,
        error: result.error || "Test e-postası gönderilemedi.",
      },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    {
      success: true,
      provider: result.provider,
      to: settings.alertEmail,
    },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}
