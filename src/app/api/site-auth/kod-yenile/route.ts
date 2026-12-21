// ============================================================================
// POST /api/site-auth/kod-yenile — 4 HANELİ KODU TEKRAR GÖNDER
// ============================================================================

import { NextResponse } from "next/server";
import { z } from "zod";
import {
  OTP_RESEND_COOLDOWN_SECONDS,
  OTP_TTL_SECONDS,
} from "@/lib/site-auth/constants";
import { maskEmailAddress } from "@/lib/site-auth/crypto";
import { sendLoginOtpEmail } from "@/lib/site-auth/email";
import {
  extractRequestIp,
  isSameOriginRequest,
  maskIpForAudit,
  summarizeUserAgent,
} from "@/lib/site-auth/server";
import {
  computeUserStatus,
  createOtpChallenge,
  findUserById,
  getOtpChallengeForResend,
  getSiteAuthSettings,
  recordAuthAuditEvent,
  updateOtpDeliveryStatus,
} from "@/lib/site-auth/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const resendSchema = z.object({
  challengeId: z.string().uuid(),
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
    const parsed = resendSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Geçersiz doğrulama oturumu." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const existing = await getOtpChallengeForResend(parsed.data.challengeId);
    if (!existing) {
      return NextResponse.json(
        { error: "Doğrulama oturumu sona ermiş. Kullanıcı adı ve şifre ile tekrar başla." },
        { status: 404, headers: NO_STORE_HEADERS },
      );
    }

    const elapsedSec = Math.floor((Date.now() - existing.createdAtMs) / 1000);
    if (elapsedSec < OTP_RESEND_COOLDOWN_SECONDS) {
      const waitSec = OTP_RESEND_COOLDOWN_SECONDS - elapsedSec;
      return NextResponse.json(
        {
          error: `Yeni kod istemek için ${waitSec} saniye bekle.`,
          retryAfter: waitSec,
        },
        { status: 429, headers: NO_STORE_HEADERS },
      );
    }

    const user = await findUserById(existing.userId);
    if (!user || computeUserStatus(user) !== "active") {
      return NextResponse.json(
        { error: "Bu hesap şu anda girişe kapalı." },
        { status: 403, headers: NO_STORE_HEADERS },
      );
    }

    const settings = await getSiteAuthSettings();
    const challenge = await createOtpChallenge({
      userId: user.id,
      username: user.username,
    });

    const ipSummary = maskIpForAudit(extractRequestIp(request));
    const emailResult = await sendLoginOtpEmail({
      to: settings.alertEmail,
      username: user.username,
      code: challenge.code,
      singleUse: user.singleUse,
      ipSummary,
      userAgentSummary: summarizeUserAgent(request),
    });

    const delivery = emailResult.sent
      ? "email_sent"
      : emailResult.provider === "none"
        ? "provider_not_configured"
        : "send_failed";

    await updateOtpDeliveryStatus(challenge.challengeId, delivery);
    await recordAuthAuditEvent({
      username: user.username,
      eventType: "otp_resent",
      ipSummary,
      detail: `Yeni 4 haneli kod üretildi (${delivery})`,
    });

    return NextResponse.json(
      {
        success: true,
        challengeId: challenge.challengeId,
        maskedEmail: maskEmailAddress(settings.alertEmail),
        delivery,
        expiresInSeconds: OTP_TTL_SECONDS,
      },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch {
    return NextResponse.json(
      { error: "Yeni kod gönderilemedi." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
