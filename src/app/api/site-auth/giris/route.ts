// ============================================================================
// POST /api/site-auth/giris — ÇOKLU KULLANICI GİRİŞİ + 4 HANELİ OTP ADIMI
// ============================================================================

import { NextResponse } from "next/server";
import { z } from "zod";
import { OTP_TTL_SECONDS } from "@/lib/site-auth/constants";
import {
  maskEmailAddress,
  randomHex,
  signSiteSessionToken,
} from "@/lib/site-auth/crypto";
import { sendLoginOtpEmail } from "@/lib/site-auth/email";
import { sanitizeNextPath } from "@/lib/site-auth/policy";
import {
  checkSiteLoginRateLimit,
  clearSiteLoginFailures,
  extractRequestIp,
  isSameOriginRequest,
  maskIpForAudit,
  recordSiteLoginFailure,
  setSiteSessionCookie,
  summarizeUserAgent,
} from "@/lib/site-auth/server";
import {
  computeUserStatus,
  createOtpChallenge,
  dummyPasswordDelay,
  findUserByUsername,
  getSiteAuthSettings,
  markUserLoggedIn,
  recordAuthAuditEvent,
  updateOtpDeliveryStatus,
  verifyStoredPassword,
} from "@/lib/site-auth/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const loginPayloadSchema = z.object({
  username: z.string().trim().min(1).max(120),
  password: z.string().min(1).max(200),
  remember: z.boolean().optional().default(true),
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

    const ip = extractRequestIp(request);
    const ipSummary = maskIpForAudit(ip);
    const uaSummary = summarizeUserAgent(request);

    const rateCheck = checkSiteLoginRateLimit(ip);
    if (!rateCheck.allowed) {
      const minutes = Math.max(1, Math.ceil(rateCheck.retryAfterSeconds / 60));
      return NextResponse.json(
        {
          error: `Çok fazla hatalı deneme yapıldı. Lütfen ${minutes} dakika sonra tekrar dene.`,
          retryAfter: rateCheck.retryAfterSeconds,
        },
        {
          status: 429,
          headers: {
            ...NO_STORE_HEADERS,
            "Retry-After": String(rateCheck.retryAfterSeconds),
          },
        },
      );
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = loginPayloadSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Lütfen kullanıcı adı ve şifre alanlarını doldur." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const { username, password, remember, next } = parsed.data;
    const user = await findUserByUsername(username);

    if (!user) {
      await dummyPasswordDelay(password);
      recordSiteLoginFailure(ip);
      await recordAuthAuditEvent({
        username,
        eventType: "login_failed",
        ipSummary,
        detail: "Bilinmeyen kullanıcı",
      });
      return NextResponse.json(
        { error: "Kullanıcı adı veya şifre hatalı." },
        { status: 401, headers: NO_STORE_HEADERS },
      );
    }

    const passwordOk = await verifyStoredPassword(password, user.passwordHash);
    if (!passwordOk) {
      recordSiteLoginFailure(ip);
      await recordAuthAuditEvent({
        username: user.username,
        eventType: "login_failed",
        ipSummary,
        detail: "Hatalı şifre",
      });
      return NextResponse.json(
        { error: "Kullanıcı adı veya şifre hatalı." },
        { status: 401, headers: NO_STORE_HEADERS },
      );
    }

    // Hesap durumu kontrolü (pasif, süresi dolmuş, tek kullanımlık tüketilmiş)
    const status = computeUserStatus(user);
    if (status === "disabled") {
      await recordAuthAuditEvent({
        username: user.username,
        eventType: "login_blocked",
        ipSummary,
        detail: "Hesap devre dışı",
      });
      return NextResponse.json(
        { error: "Bu hesap yönetici tarafından devre dışı bırakıldı." },
        { status: 403, headers: NO_STORE_HEADERS },
      );
    }
    if (status === "expired") {
      await recordAuthAuditEvent({
        username: user.username,
        eventType: "login_blocked",
        ipSummary,
        detail: "Hesap süresi dolmuş",
      });
      return NextResponse.json(
        { error: "Bu hesabın geçerlilik süresi doldu." },
        { status: 403, headers: NO_STORE_HEADERS },
      );
    }
    if (status === "used") {
      await recordAuthAuditEvent({
        username: user.username,
        eventType: "login_blocked",
        ipSummary,
        detail: "Tek kullanımlık hesap tüketildi",
      });
      return NextResponse.json(
        {
          error:
            "Bu tek kullanımlık hesap daha önce kullanıldı. Yeni giriş için yöneticiden tekrar aktif edilmesi gerekir.",
        },
        { status: 403, headers: NO_STORE_HEADERS },
      );
    }

    clearSiteLoginFailures(ip);

    // 4 haneli e-posta doğrulama kodu gerektiren hesaplar (hsyn, hsyn1 vb.)
    if (user.requireEmailOtp) {
      const settings = await getSiteAuthSettings();
      const challenge = await createOtpChallenge({
        userId: user.id,
        username: user.username,
      });

      const emailResult = await sendLoginOtpEmail({
        to: settings.alertEmail,
        username: user.username,
        code: challenge.code,
        singleUse: user.singleUse,
        ipSummary,
        userAgentSummary: uaSummary,
      });

      const delivery = emailResult.sent
        ? "email_sent"
        : emailResult.provider === "none"
          ? "provider_not_configured"
          : "send_failed";

      await updateOtpDeliveryStatus(challenge.challengeId, delivery);
      await recordAuthAuditEvent({
        username: user.username,
        eventType: "otp_issued",
        ipSummary,
        detail:
          delivery === "email_sent"
            ? `4 haneli kod ${maskEmailAddress(settings.alertEmail)} adresine gönderildi`
            : delivery === "provider_not_configured"
              ? "E-posta gönderici tanımlı değil (kod /ayarlar panelinde görünür)"
              : `E-posta gönderimi başarısız (${emailResult.error ?? "hata"})`,
      });

      return NextResponse.json(
        {
          success: true,
          status: "otp_required",
          challengeId: challenge.challengeId,
          username: user.username,
          maskedEmail: maskEmailAddress(settings.alertEmail),
          delivery,
          expiresInSeconds: OTP_TTL_SECONDS,
          ephemeral: !user.rememberAllowed,
          singleUse: user.singleUse,
        },
        { status: 200, headers: NO_STORE_HEADERS },
      );
    }

    // Doğrudan giriş (admin — 180 gün kalıcı, doğrulama kodsuz; veya OTP kapatılmış hesap)
    const updatedUser = (await markUserLoggedIn(user.id)) ?? user;
    const ephemeral = !updatedUser.rememberAllowed;
    const effectiveRemember = !ephemeral && remember;
    const tabKey = ephemeral ? randomHex(16) : null;

    const token = await signSiteSessionToken({
      userId: updatedUser.id,
      username: updatedUser.username,
      role: updatedUser.role,
      remember: effectiveRemember,
      ephemeral,
      singleUse: updatedUser.singleUse,
      tokenVersion: updatedUser.tokenVersion,
      tabKey,
    });

    await recordAuthAuditEvent({
      username: updatedUser.username,
      eventType: "login_success",
      ipSummary,
      detail: ephemeral
        ? "Geçici oturum açıldı"
        : effectiveRemember
          ? "Kalıcı oturum (180 gün)"
          : "Tarayıcı oturumu",
    });

    const redirectTo = sanitizeNextPath(next);
    const response = NextResponse.json(
      {
        success: true,
        status: "authenticated",
        user: { username: updatedUser.username, role: updatedUser.role },
        remember: effectiveRemember,
        ephemeral,
        singleUse: updatedUser.singleUse,
        tabKey,
        redirectTo,
      },
      { status: 200, headers: NO_STORE_HEADERS },
    );

    setSiteSessionCookie(response, request, token, {
      remember: effectiveRemember,
      ephemeral,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Giriş işlemi sırasında beklenmeyen bir hata oluştu." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
