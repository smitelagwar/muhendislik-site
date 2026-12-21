// ============================================================================
// PATCH /api/site-auth/admin/settings — GÜVENLİK E-POSTA AYARLARI
// ============================================================================

import { NextResponse } from "next/server";
import { z } from "zod";
import {
  extractRequestIp,
  isSameOriginRequest,
  maskIpForAudit,
  requireAdminSiteSession,
} from "@/lib/site-auth/server";
import {
  recordAuthAuditEvent,
  updateSiteAuthSettings,
} from "@/lib/site-auth/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const settingsSchema = z.object({
  alertEmail: z.string().trim().email("Geçerli bir e-posta adresi girin.").optional(),
  notifyOnLogin: z.boolean().optional(),
});

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
};

export async function PATCH(request: Request) {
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

  const rawBody = await request.json().catch(() => null);
  const parsed = settingsSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Geçersiz ayar verisi." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const settings = await updateSiteAuthSettings(parsed.data);
  await recordAuthAuditEvent({
    username: admin.username,
    eventType: "settings_updated",
    ipSummary: maskIpForAudit(extractRequestIp(request)),
    detail: `Doğrulama e-postası: ${settings.alertEmail}`,
  });

  return NextResponse.json(
    { success: true, settings },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}
