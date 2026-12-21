// ============================================================================
// POST /api/site-auth/admin/users — YENİ KULLANICI / TEK KULLANIMLIK HESAP EKLE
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
  createSiteUser,
  recordAuthAuditEvent,
  toPublicUser,
} from "@/lib/site-auth/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createUserSchema = z.object({
  username: z.string().trim().min(2).max(32),
  password: z.string().min(4).max(120),
  singleUse: z.boolean().optional().default(false),
  requireEmailOtp: z.boolean().optional().default(true),
  expiresInHours: z.number().int().min(1).max(24 * 365).nullable().optional(),
  note: z.string().max(220).nullable().optional(),
});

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

  const rawBody = await request.json().catch(() => null);
  const parsed = createUserSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Kullanıcı adı (en az 2 karakter) ve şifre (en az 4 karakter) zorunludur." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  try {
    const created = await createSiteUser(parsed.data);
    await recordAuthAuditEvent({
      username: created.username,
      eventType: "user_created",
      ipSummary: maskIpForAudit(extractRequestIp(request)),
      detail: created.singleUse
        ? "Yönetici tarafından tek kullanımlık hesap oluşturuldu"
        : "Yönetici tarafından geçici hesap oluşturuldu",
    });

    return NextResponse.json(
      { success: true, user: toPublicUser(created) },
      { status: 201, headers: NO_STORE_HEADERS },
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Kullanıcı oluşturulamadı." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }
}
