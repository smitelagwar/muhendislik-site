// ============================================================================
// POST /api/site-auth/admin/revoke-all — TÜM GEÇİCİ OTURUMLARI ANINDA KAPAT
// ============================================================================

import { NextResponse } from "next/server";
import {
  extractRequestIp,
  isSameOriginRequest,
  maskIpForAudit,
  requireAdminSiteSession,
} from "@/lib/site-auth/server";
import {
  recordAuthAuditEvent,
  revokeAllNonAdminSessions,
} from "@/lib/site-auth/store";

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

  const affected = await revokeAllNonAdminSessions();
  await recordAuthAuditEvent({
    username: admin.username,
    eventType: "sessions_revoked_all",
    ipSummary: maskIpForAudit(extractRequestIp(request)),
    detail: `${affected} geçici hesabın aktif oturumları kapatıldı`,
  });

  return NextResponse.json(
    { success: true, affected },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}
