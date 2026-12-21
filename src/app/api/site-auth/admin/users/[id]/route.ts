// ============================================================================
// PATCH & DELETE /api/site-auth/admin/users/[id] — KULLANICI GÜNCELLE / SİL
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
  deleteSiteUser,
  findUserById,
  recordAuthAuditEvent,
  toPublicUser,
  updateSiteUser,
} from "@/lib/site-auth/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const patchUserSchema = z.object({
  password: z.string().min(4).max(120).optional(),
  isActive: z.boolean().optional(),
  requireEmailOtp: z.boolean().optional(),
  singleUse: z.boolean().optional(),
  resetSingleUse: z.boolean().optional(),
  revokeSessions: z.boolean().optional(),
  expiresInHours: z.number().int().min(1).max(24 * 365).nullable().optional(),
  note: z.string().max(220).nullable().optional(),
});

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
};

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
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

  const { id } = await context.params;
  const rawBody = await request.json().catch(() => null);
  const parsed = patchUserSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Geçersiz güncelleme verisi." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  try {
    const updated = await updateSiteUser(id, parsed.data);
    await recordAuthAuditEvent({
      username: updated.username,
      eventType: "user_updated",
      ipSummary: maskIpForAudit(extractRequestIp(request)),
      detail: parsed.data.revokeSessions
        ? "Oturumlar sonlandırıldı"
        : parsed.data.resetSingleUse
          ? "Tek kullanımlık hak yenilendi"
          : parsed.data.password
            ? "Şifre güncellendi"
            : "Hesap ayarları güncellendi",
    });

    return NextResponse.json(
      { success: true, user: toPublicUser(updated) },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Kullanıcı güncellenemedi." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
}

export async function DELETE(request: Request, context: RouteContext) {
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

  const { id } = await context.params;
  try {
    const target = await findUserById(id);
    await deleteSiteUser(id);
    await recordAuthAuditEvent({
      username: target?.username || id,
      eventType: "user_deleted",
      ipSummary: maskIpForAudit(extractRequestIp(request)),
      detail: "Kullanıcı yönetici tarafından silindi",
    });
    return NextResponse.json({ success: true }, { status: 200, headers: NO_STORE_HEADERS });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Kullanıcı silinemedi." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
}
