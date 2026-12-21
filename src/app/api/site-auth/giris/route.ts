// ============================================================================
// POST /api/site-auth/giris — SİTE GENELİ GİRİŞ ENDPOINTİ
// ============================================================================

import { NextResponse } from "next/server";
import { z } from "zod";
import {
  signSiteSessionToken,
  verifySiteCredentials,
} from "@/lib/site-auth/crypto";
import { sanitizeNextPath } from "@/lib/site-auth/policy";
import {
  checkSiteLoginRateLimit,
  clearSiteLoginFailures,
  extractRequestIp,
  isSameOriginRequest,
  recordSiteLoginFailure,
  setSiteSessionCookie,
} from "@/lib/site-auth/server";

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
    const verification = await verifySiteCredentials(username, password);

    if (!verification.valid) {
      recordSiteLoginFailure(ip);
      return NextResponse.json(
        { error: "Kullanıcı adı veya şifre hatalı." },
        { status: 401, headers: NO_STORE_HEADERS },
      );
    }

    clearSiteLoginFailures(ip);
    const token = await signSiteSessionToken({
      username: verification.canonicalUsername,
      remember,
    });
    const redirectTo = sanitizeNextPath(next);

    const response = NextResponse.json(
      {
        success: true,
        user: { username: verification.canonicalUsername },
        remember,
        redirectTo,
      },
      { status: 200, headers: NO_STORE_HEADERS },
    );

    setSiteSessionCookie(response, request, token, remember);
    return response;
  } catch {
    return NextResponse.json(
      { error: "Giriş işlemi sırasında beklenmeyen bir hata oluştu." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
