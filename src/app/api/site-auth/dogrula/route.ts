// ============================================================================
// POST /api/site-auth/dogrula — 4 HANELİ E-POSTA KODU DOĞRULAMA ENDPOINTİ
// ============================================================================

import { NextResponse } from "next/server";
import { z } from "zod";
import { randomHex, signSiteSessionToken } from "@/lib/site-auth/crypto";
import { sanitizeNextPath } from "@/lib/site-auth/policy";
import {
  extractRequestIp,
  isSameOriginRequest,
  maskIpForAudit,
  setSiteSessionCookie,
} from "@/lib/site-auth/server";
import {
  markUserLoggedIn,
  recordAuthAuditEvent,
  verifyAndConsumeOtpChallenge,
} from "@/lib/site-auth/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const verifySchema = z.object({
  challengeId: z.string().uuid(),
  code: z.string().trim().min(4).max(8),
  next: z.string().max(1024).optional(),
});

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
};

export async function POST(request: Request) {
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json(
        { error: "İstek kaynağı doğrulanamadı." },
        { status: 403, headers: NO_STORE_HEADERS },
      );
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = verifySchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Lütfen 4 haneli doğrulama kodunu eksiksiz gir." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const ipSummary = maskIpForAudit(extractRequestIp(request));
    const { challengeId, code, next } = parsed.data;
    const verification = await verifyAndConsumeOtpChallenge({ challengeId, code });

    if (!verification.ok) {
      await recordAuthAuditEvent({
        username: "otp-dogrulama",
        eventType: "otp_failed",
        ipSummary,
        detail: `Durum: ${verification.reason}`,
      });

      const messages: Record<typeof verification.reason, string> = {
        not_found: "Doğrulama oturumu bulunamadı veya zaten kullanıldı. Yeniden giriş yap.",
        expired: "Doğrulama kodunun süresi doldu. Yeni kod isteyebilirsin.",
        locked: "Çok fazla hatalı kod denendi. Güvenlik nedeniyle yeni kod istemelisin.",
        user_blocked: "Bu hesap artık girişe açık değil.",
        mismatch:
          typeof verification.remainingAttempts === "number"
            ? `Kod hatalı. Kalan deneme hakkı: ${verification.remainingAttempts}.`
            : "4 haneli doğrulama kodu hatalı.",
      };

      const statusCode =
        verification.reason === "locked"
          ? 429
          : verification.reason === "user_blocked"
            ? 403
            : 401;

      return NextResponse.json(
        {
          error: messages[verification.reason],
          reason: verification.reason,
          remainingAttempts: verification.remainingAttempts,
        },
        { status: statusCode, headers: NO_STORE_HEADERS },
      );
    }

    const updatedUser = (await markUserLoggedIn(verification.user.id)) ?? verification.user;
    const ephemeral = !updatedUser.rememberAllowed;
    const tabKey = ephemeral ? randomHex(16) : null;

    const token = await signSiteSessionToken({
      userId: updatedUser.id,
      username: updatedUser.username,
      role: updatedUser.role,
      remember: false,
      ephemeral,
      singleUse: updatedUser.singleUse,
      tokenVersion: updatedUser.tokenVersion,
      tabKey,
    });

    await recordAuthAuditEvent({
      username: updatedUser.username,
      eventType: "login_success_otp",
      ipSummary,
      detail: updatedUser.singleUse
        ? "4 haneli kodla tek kullanımlık oturum açıldı (hesap tüketildi)"
        : "4 haneli kodla geçici oturum açıldı",
    });

    const redirectTo = sanitizeNextPath(next);
    const response = NextResponse.json(
      {
        success: true,
        status: "authenticated",
        user: { username: updatedUser.username, role: updatedUser.role },
        remember: false,
        ephemeral,
        singleUse: updatedUser.singleUse,
        tabKey,
        redirectTo,
      },
      { status: 200, headers: NO_STORE_HEADERS },
    );

    setSiteSessionCookie(response, request, token, {
      remember: false,
      ephemeral,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Kod doğrulama sırasında beklenmeyen bir hata oluştu." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
