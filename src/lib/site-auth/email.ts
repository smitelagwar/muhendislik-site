// ============================================================================
// E-POSTA DOĞRULAMA KODU VE GÜVENLİK BİLDİRİMİ GÖNDERİCİSİ
// Desteklenen sağlayıcılar:
//   1. Resend API (RESEND_API_KEY)
//   2. Gmail / Özel SMTPS (GMAIL_APP_PASSWORD veya SMTP_PASS + SMTP_USER/HOST)
// ============================================================================

import crypto from "node:crypto";
import tls from "node:tls";
import { DEFAULT_ALERT_EMAIL } from "./constants";

export type EmailProviderKind = "resend" | "smtp" | "none";

export interface EmailProviderStatus {
  configured: boolean;
  provider: EmailProviderKind;
  senderLabel: string;
}

export interface SendEmailResult {
  sent: boolean;
  provider: EmailProviderKind;
  error?: string;
}

function getResendConfig() {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return null;
  const from =
    process.env.SITE_AUTH_EMAIL_FROM?.trim() ||
    "İnşa Blog Güvenlik <onboarding@resend.dev>";
  return { apiKey, from };
}

function getSmtpConfig() {
  const pass = (
    process.env.SITE_AUTH_SMTP_PASS ||
    process.env.SMTP_PASS ||
    process.env.GMAIL_APP_PASSWORD ||
    ""
  )
    .replace(/\s+/g, "")
    .trim();

  if (!pass) return null;

  const user = (
    process.env.SITE_AUTH_SMTP_USER ||
    process.env.SMTP_USER ||
    process.env.GMAIL_USER ||
    DEFAULT_ALERT_EMAIL
  ).trim();

  const host = (
    process.env.SITE_AUTH_SMTP_HOST ||
    process.env.SMTP_HOST ||
    "smtp.gmail.com"
  ).trim();

  const port = Number(
    process.env.SITE_AUTH_SMTP_PORT || process.env.SMTP_PORT || "465",
  );

  return {
    host,
    port: Number.isFinite(port) && port > 0 ? port : 465,
    user,
    pass,
    from:
      process.env.SITE_AUTH_EMAIL_FROM?.trim() ||
      `İnşa Blog Güvenlik <${user}>`,
  };
}

export function getEmailProviderStatus(): EmailProviderStatus {
  const resend = getResendConfig();
  if (resend) {
    return {
      configured: true,
      provider: "resend",
      senderLabel: `Resend (${resend.from})`,
    };
  }
  const smtp = getSmtpConfig();
  if (smtp) {
    return {
      configured: true,
      provider: "smtp",
      senderLabel: `SMTP (${smtp.host} · ${smtp.user})`,
    };
  }
  return {
    configured: false,
    provider: "none",
    senderLabel: "Yapılandırılmadı",
  };
}

function encodeMimeWordUtf8(text: string): string {
  return `=?UTF-8?B?${Buffer.from(text, "utf8").toString("base64")}?=`;
}

function wrapBase64(input: string): string {
  const b64 = Buffer.from(input, "utf8").toString("base64");
  const lines: string[] = [];
  for (let i = 0; i < b64.length; i += 76) {
    lines.push(b64.slice(i, i + 76));
  }
  return lines.join("\r\n");
}

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]/g, " ").trim();
}

function formatAddressHeader(raw: string): string {
  const cleaned = sanitizeHeaderValue(raw);
  const match = /^(.+?)\s*<([^>]+)>$/.exec(cleaned);
  if (match) {
    const displayName = match[1].replace(/^"|"$/g, "").trim();
    const emailAddr = match[2].trim();
    if (displayName && /[^\x20-\x7E]/.test(displayName)) {
      return `${encodeMimeWordUtf8(displayName)} <${emailAddr}>`;
    }
    return displayName ? `${displayName} <${emailAddr}>` : `<${emailAddr}>`;
  }
  return cleaned;
}

/**
 * Sıfır dış bağımlılıkla RFC 5321 uyumlu TLS SMTPS (port 465) istemcisi.
 */
async function sendViaSmtps(options: {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
  to: string;
  subject: string;
  html: string;
}): Promise<void> {
  return new Promise((resolve, reject) => {
    const socket = tls.connect({
      host: options.host,
      port: options.port,
      servername: options.host,
      rejectUnauthorized: true,
    });

    let settled = false;
    let buffer = "";
    let step = 0;

    const finish = (err?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      try {
        socket.end();
      } catch {
        // yoksay
      }
      if (err) reject(err);
      else resolve();
    };

    const timeout = setTimeout(() => {
      finish(new Error("SMTP bağlantı zaman aşımı."));
    }, 12000);

    const writeLine = (line: string) => {
      socket.write(`${line}\r\n`);
    };

    const buildMimeMessage = () => {
      const fromAddr = formatAddressHeader(options.from);
      const toAddr = sanitizeHeaderValue(options.to);
      const encodedSubject = encodeMimeWordUtf8(options.subject);
      const dateHeader = new Date().toUTCString();
      const messageId = `<${crypto.randomUUID()}@muhendislik-site.vercel.app>`;
      const bodyBase64 = wrapBase64(options.html);
      return [
        `From: ${fromAddr}`,
        `To: ${toAddr}`,
        `Subject: ${encodedSubject}`,
        `Date: ${dateHeader}`,
        `Message-ID: ${messageId}`,
        `MIME-Version: 1.0`,
        `Content-Type: text/html; charset=UTF-8`,
        `Content-Transfer-Encoding: base64`,
        ``,
        bodyBase64,
        `.`,
      ].join("\r\n");
    };

    const handleResponse = (code: number, fullLine: string) => {
      if (step === 0) {
        if (code !== 220) return finish(new Error(`SMTP karşılama hatası: ${fullLine}`));
        step = 1;
        writeLine("EHLO muhendislik-site.vercel.app");
      } else if (step === 1) {
        if (code !== 250) return finish(new Error(`SMTP EHLO hatası: ${fullLine}`));
        step = 2;
        writeLine("AUTH LOGIN");
      } else if (step === 2) {
        if (code !== 334) return finish(new Error(`SMTP AUTH hatası: ${fullLine}`));
        step = 3;
        writeLine(Buffer.from(options.user, "utf8").toString("base64"));
      } else if (step === 3) {
        if (code !== 334) return finish(new Error(`SMTP kullanıcı doğrulama hatası: ${fullLine}`));
        step = 4;
        writeLine(Buffer.from(options.pass, "utf8").toString("base64"));
      } else if (step === 4) {
        if (code !== 235) return finish(new Error(`SMTP şifre reddedildi (${code}).`));
        step = 5;
        writeLine(`MAIL FROM:<${sanitizeHeaderValue(options.user)}>`);
      } else if (step === 5) {
        if (code !== 250) return finish(new Error(`SMTP MAIL FROM hatası: ${fullLine}`));
        step = 6;
        writeLine(`RCPT TO:<${sanitizeHeaderValue(options.to)}>`);
      } else if (step === 6) {
        if (code !== 250 && code !== 251) {
          return finish(new Error(`SMTP RCPT TO hatası: ${fullLine}`));
        }
        step = 7;
        writeLine("DATA");
      } else if (step === 7) {
        if (code !== 354) return finish(new Error(`SMTP DATA hatası: ${fullLine}`));
        step = 8;
        writeLine(buildMimeMessage());
      } else if (step === 8) {
        if (code !== 250) return finish(new Error(`SMTP gönderim reddedildi: ${fullLine}`));
        step = 9;
        writeLine("QUIT");
        finish();
      }
    };

    socket.on("data", (chunk) => {
      buffer += chunk.toString("utf8");
      const lines = buffer.split("\r\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line) continue;
        // Çok satırlı yanıt (250-...) devam ediyorsa son satırı (250 ...) bekle
        if (/^\d{3}-/.test(line)) continue;
        const match = /^(\d{3})\s?(.*)$/.exec(line);
        if (match) {
          handleResponse(Number(match[1]), line);
        }
      }
    });

    socket.on("error", (err) => finish(err));
    socket.on("close", () => {
      if (!settled) finish(new Error("SMTP bağlantısı beklenmeden kapandı."));
    });
  });
}

async function sendHtmlEmail(options: {
  to: string;
  subject: string;
  html: string;
}): Promise<SendEmailResult> {
  const resend = getResendConfig();
  if (resend) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resend.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: resend.from,
          to: [options.to],
          subject: options.subject,
          html: options.html,
        }),
      });
      if (!response.ok) {
        const text = await response.text().catch(() => "");
        return {
          sent: false,
          provider: "resend",
          error: `Resend HTTP ${response.status}: ${text.slice(0, 140)}`,
        };
      }
      return { sent: true, provider: "resend" };
    } catch (err) {
      return {
        sent: false,
        provider: "resend",
        error: err instanceof Error ? err.message : "Resend bağlantı hatası",
      };
    }
  }

  const smtp = getSmtpConfig();
  if (smtp) {
    try {
      await sendViaSmtps({
        ...smtp,
        to: options.to,
        subject: options.subject,
        html: options.html,
      });
      return { sent: true, provider: "smtp" };
    } catch (err) {
      return {
        sent: false,
        provider: "smtp",
        error: err instanceof Error ? err.message : "SMTP gönderim hatası",
      };
    }
  }

  return {
    sent: false,
    provider: "none",
    error: "E-posta gönderici (GMAIL_APP_PASSWORD / SMTP_PASS veya RESEND_API_KEY) tanımlı değil.",
  };
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export async function sendLoginOtpEmail(options: {
  to: string;
  username: string;
  code: string;
  singleUse: boolean;
  ipSummary: string;
  userAgentSummary: string;
}): Promise<SendEmailResult> {
  const nowStr = new Intl.DateTimeFormat("tr-TR", {
    dateStyle: "medium",
    timeStyle: "medium",
    timeZone: "Europe/Istanbul",
  }).format(new Date());

  const modeBadge = options.singleUse
    ? "Tek Kullanımlık Geçici Hesap"
    : "Başka Bilgisayar · Geçici Oturum";

  const html = `
  <div style="background:#f5f5f1;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#121212;">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #dcdcd5;">
      <div style="background:#0e262a;padding:22px 28px;color:#ffffff;">
        <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#e59a54;">İNŞA BLOG · GÜVENLİK DOĞRULAMASI</div>
        <div style="font-size:20px;font-weight:600;margin-top:6px;">4 Haneli Giriş Kodu</div>
      </div>
      <div style="padding:28px;">
        <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#3c3c37;">
          <strong>${escapeHtml(options.username)}</strong> hesabı ile portala giriş isteği yapıldı.
          Devam etmek için aşağıdaki 4 haneli kodu 5 dakika içinde girin:
        </p>
        <div style="margin:22px 0;padding:20px;background:#f5f5f1;border:1px solid #dcdcd5;text-align:center;">
          <span style="font-family:'Courier New',monospace;font-size:38px;font-weight:700;letter-spacing:14px;color:#0e262a;">${escapeHtml(options.code)}</span>
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:12px;color:#5c5c56;margin-top:16px;">
          <tr><td style="padding:5px 0;border-bottom:1px solid #ecece6;">Hesap türü</td><td style="padding:5px 0;border-bottom:1px solid #ecece6;text-align:right;font-weight:600;color:#121212;">${escapeHtml(modeBadge)}</td></tr>
          <tr><td style="padding:5px 0;border-bottom:1px solid #ecece6;">Zaman (TR)</td><td style="padding:5px 0;border-bottom:1px solid #ecece6;text-align:right;">${escapeHtml(nowStr)}</td></tr>
          <tr><td style="padding:5px 0;border-bottom:1px solid #ecece6;">IP / Cihaz</td><td style="padding:5px 0;border-bottom:1px solid #ecece6;text-align:right;">${escapeHtml(options.ipSummary)} · ${escapeHtml(options.userAgentSummary)}</td></tr>
        </table>
        <p style="margin:20px 0 0;font-size:12px;line-height:1.5;color:#787870;">
          Bu giriş size ait değilse kodu kimseyle paylaşmayın ve yönetici hesabınızdan <strong>/ayarlar</strong> paneline girerek hesabı devre dışı bırakın.
        </p>
      </div>
    </div>
  </div>`;

  return sendHtmlEmail({
    to: options.to,
    subject: `[İnşa Blog] ${options.code} — ${options.username} giriş doğrulama kodu`,
    html,
  });
}

export async function sendTestSecurityEmail(to: string): Promise<SendEmailResult> {
  const html = `
  <div style="background:#f5f5f1;padding:28px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#121212;">
    <div style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #dcdcd5;padding:24px;">
      <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#4353ff;">İNŞA BLOG · TEST BİLDİRİMİ</div>
      <h2 style="margin:8px 0 12px;font-size:18px;color:#0e262a;">E-posta doğrulama sistemi aktif</h2>
      <p style="margin:0;font-size:14px;line-height:1.6;color:#4a4a44;">
        4 haneli giriş doğrulama kodları ve güvenlik bildirimleri bu adrese (${escapeHtml(to)}) sorunsuz olarak iletilmektedir.
      </p>
    </div>
  </div>`;

  return sendHtmlEmail({
    to,
    subject: "[İnşa Blog] Güvenlik e-postası test bildirimi",
    html,
  });
}
