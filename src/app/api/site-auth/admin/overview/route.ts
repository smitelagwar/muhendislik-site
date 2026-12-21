// ============================================================================
// GET /api/site-auth/admin/overview — YÖNETİCİ PANELİ ÖZET VERİSİ
// ============================================================================

import { NextResponse } from "next/server";
import { getEmailProviderStatus } from "@/lib/site-auth/email";
import { requireAdminSiteSession } from "@/lib/site-auth/server";
import {
  getSiteAuthSettings,
  listActiveOtpPreviews,
  listAllUsers,
  listRecentAuthAudits,
  toPublicUser,
} from "@/lib/site-auth/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
};

export async function GET() {
  const admin = await requireAdminSiteSession();
  if (!admin) {
    return NextResponse.json(
      { error: "Bu kaynak için yönetici oturumu gereklidir." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const [users, settings, activeOtps, audits] = await Promise.all([
    listAllUsers(),
    getSiteAuthSettings(),
    listActiveOtpPreviews(),
    listRecentAuthAudits(30),
  ]);

  return NextResponse.json(
    {
      currentUser: { username: admin.username, role: admin.role },
      users: users.map(toPublicUser),
      settings,
      emailProvider: getEmailProviderStatus(),
      activeOtps,
      audits,
    },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}
