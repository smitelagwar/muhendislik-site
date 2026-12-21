"use client";

import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  ShieldAlert,
  User,
} from "lucide-react";
import { markEphemeralTabSession } from "./site-auth-sync";
import styles from "./login-screen.module.css";

interface LoginScreenProps {
  nextPath: string;
  reason?: string;
}

interface OtpChallengeState {
  challengeId: string;
  username: string;
  maskedEmail: string;
  delivery: "email_sent" | "provider_not_configured" | "send_failed";
  expiresAtMs: number;
  ephemeral: boolean;
  singleUse: boolean;
}

export function LoginScreen({ nextPath, reason }: LoginScreenProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  // Adım 2: Yalnızca e-posta doğrulamalı hesaplar (hsyn, hsyn1 vb.) için 4 haneli kod
  const [otpChallenge, setOtpChallenge] = useState<OtpChallengeState | null>(null);
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", ""]);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resending, setResending] = useState(false);

  const usernameRef = useRef<HTMLInputElement>(null);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([null, null, null, null]);

  useEffect(() => {
    if (!otpChallenge) {
      usernameRef.current?.focus();
    } else {
      otpRefs.current[0]?.focus();
    }
  }, [otpChallenge]);

  // 4 haneli kod geri sayım ve tekrar gönderim sayacı
  useEffect(() => {
    if (!otpChallenge) return;
    const tick = () => {
      const rem = Math.max(0, Math.ceil((otpChallenge.expiresAtMs - Date.now()) / 1000));
      setSecondsLeft(rem);
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [otpChallenge]);

  const reasonBanner =
    reason === "session_ended"
      ? "Geçici oturumun tarayıcı kapanması nedeniyle sonlandırıldı. Devam etmek için tekrar giriş yap."
      : reason === "idle"
        ? "Geçici oturumun uzun süre işlem yapılmadığı için güvenlik gereği kapatıldı."
        : null;

  const isNonAdminDraft =
    username.trim().length > 0 && username.trim().toLowerCase() !== "admin";

  const handlePasswordKeyEvent = (event: KeyboardEvent<HTMLInputElement>) => {
    if (typeof event.getModifierState === "function") {
      setCapsLockOn(event.getModifierState("CapsLock"));
    }
  };

  const handlePanelMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: nx * 10, y: ny * 10 });
  };

  const handlePanelMouseLeave = () => {
    setTilt({ x: 0, y: 0 });
  };

  const finishAuthenticatedRedirect = (payload: {
    redirectTo?: string;
    ephemeral?: boolean;
    tabKey?: string | null;
  }) => {
    if (payload.ephemeral && payload.tabKey) {
      markEphemeralTabSession(payload.tabKey);
    }
    const target = payload.redirectTo || "/";
    window.location.replace(target);
  };

  // ADIM 1: Kullanıcı adı + Şifre
  const handleCredentialsSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const trimmedUser = username.trim();
    if (!trimmedUser || !password) {
      setError("Lütfen kullanıcı adı ve şifre alanlarını doldur.");
      setShakeKey((k) => k + 1);
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/site-auth/giris", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          username: trimmedUser,
          password,
          remember: trimmedUser.toLowerCase() === "admin" ? remember : false,
          next: nextPath,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        success?: boolean;
        status?: "authenticated" | "otp_required";
        error?: string;
        redirectTo?: string;
        ephemeral?: boolean;
        singleUse?: boolean;
        tabKey?: string | null;
        challengeId?: string;
        username?: string;
        maskedEmail?: string;
        delivery?: "email_sent" | "provider_not_configured" | "send_failed";
        expiresInSeconds?: number;
      };

      if (!response.ok || !payload.success) {
        setError(payload.error || "Kullanıcı adı veya şifre hatalı.");
        setShakeKey((k) => k + 1);
        setSubmitting(false);
        return;
      }

      if (payload.status === "otp_required" && payload.challengeId) {
        setOtpDigits(["", "", "", ""]);
        setResendCooldown(30);
        setOtpChallenge({
          challengeId: payload.challengeId,
          username: payload.username || trimmedUser,
          maskedEmail: payload.maskedEmail || "hs***@gmail.com",
          delivery: payload.delivery || "email_sent",
          expiresAtMs: Date.now() + (payload.expiresInSeconds ?? 300) * 1000,
          ephemeral: Boolean(payload.ephemeral),
          singleUse: Boolean(payload.singleUse),
        });
        setSubmitting(false);
        return;
      }

      finishAuthenticatedRedirect(payload);
    } catch {
      setError("Sunucuya bağlanılamadı. Lütfen tekrar dene.");
      setShakeKey((k) => k + 1);
      setSubmitting(false);
    }
  };

  // ADIM 2: 4 Haneli Kod Doğrulama
  const submitOtpCode = async (codeOverride?: string) => {
    if (!otpChallenge || submitting) return;
    const code = (codeOverride ?? otpDigits.join("")).replace(/\D/g, "");
    if (code.length !== 4) {
      setError("Lütfen 4 haneli doğrulama kodunu eksiksiz gir.");
      setShakeKey((k) => k + 1);
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/site-auth/dogrula", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          challengeId: otpChallenge.challengeId,
          code,
          next: nextPath,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        success?: boolean;
        error?: string;
        redirectTo?: string;
        ephemeral?: boolean;
        tabKey?: string | null;
      };

      if (!response.ok || !payload.success) {
        setError(payload.error || "Doğrulama kodu hatalı.");
        setShakeKey((k) => k + 1);
        setOtpDigits(["", "", "", ""]);
        setSubmitting(false);
        window.setTimeout(() => otpRefs.current[0]?.focus(), 50);
        return;
      }

      finishAuthenticatedRedirect(payload);
    } catch {
      setError("Sunucuya bağlanılamadı. Lütfen tekrar dene.");
      setShakeKey((k) => k + 1);
      setSubmitting(false);
    }
  };

  const handleOtpSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitOtpCode();
  };

  const handleOtpDigitChange = (index: number, rawValue: string) => {
    const cleaned = rawValue.replace(/\D/g, "");
    if (error) setError(null);

    if (cleaned.length > 1) {
      const next = ["", "", "", ""];
      for (let i = 0; i < 4; i += 1) {
        next[i] = cleaned[i] ?? "";
      }
      setOtpDigits(next);
      const focusIdx = Math.min(3, cleaned.length);
      otpRefs.current[focusIdx]?.focus();
      if (cleaned.length >= 4) {
        void submitOtpCode(cleaned.slice(0, 4));
      }
      return;
    }

    const next = [...otpDigits];
    next[index] = cleaned;
    setOtpDigits(next);
    if (cleaned && index < 3) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace" && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "");
    if (!pasted) return;
    event.preventDefault();
    const next = ["", "", "", ""];
    for (let i = 0; i < 4; i += 1) {
      next[i] = pasted[i] ?? "";
    }
    setOtpDigits(next);
    if (pasted.length >= 4) {
      void submitOtpCode(pasted.slice(0, 4));
    } else {
      otpRefs.current[Math.min(3, pasted.length)]?.focus();
    }
  };

  const handleResendCode = async () => {
    if (!otpChallenge || resending || resendCooldown > 0) return;
    setResending(true);
    setError(null);
    try {
      const response = await fetch("/api/site-auth/kod-yenile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ challengeId: otpChallenge.challengeId }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        success?: boolean;
        challengeId?: string;
        maskedEmail?: string;
        delivery?: "email_sent" | "provider_not_configured" | "send_failed";
        expiresInSeconds?: number;
        error?: string;
      };
      if (!response.ok || !payload.success || !payload.challengeId) {
        setError(payload.error || "Yeni kod gönderilemedi.");
      } else {
        setOtpDigits(["", "", "", ""]);
        setResendCooldown(30);
        setOtpChallenge({
          ...otpChallenge,
          challengeId: payload.challengeId,
          maskedEmail: payload.maskedEmail || otpChallenge.maskedEmail,
          delivery: payload.delivery || otpChallenge.delivery,
          expiresAtMs: Date.now() + (payload.expiresInSeconds ?? 300) * 1000,
        });
        otpRefs.current[0]?.focus();
      }
    } finally {
      setResending(false);
    }
  };

  const formatCountdown = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  return (
    <div
      className="relative flex min-h-[100dvh] w-full items-center justify-center overflow-hidden px-4 py-8 sm:px-6 lg:px-8"
      style={{
        backgroundColor: "#f5f5f1",
        backgroundImage:
          "radial-gradient(circle at 1px 1px, #d3d3cb 1px, transparent 0)",
        backgroundSize: "18px 18px",
      }}
    >
      {/* Yumuşak mimari kâğıt ortam ışığı */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 68% 58% at 50% 42%, rgba(255,255,255,0.68) 0%, rgba(245,245,241,0) 72%)",
        }}
      />

      {/* Ana bölünmüş giriş kartı */}
      <div
        key={shakeKey > 0 ? `card-${shakeKey}` : "card-initial"}
        className={`relative z-10 grid w-full max-w-[880px] overflow-hidden border border-[#dcdcd5] bg-white shadow-[0_34px_80px_-34px_rgba(14,38,42,0.28),0_2px_6px_rgba(14,38,42,0.05)] md:grid-cols-[0.94fr_1.06fr] ${
          shakeKey > 0 ? styles.cardShake : styles.cardEnter
        }`}
      >
        {/* SOL PANEL — Koyu Mimari Pafta & İzometrik Çizim */}
        <div
          onMouseMove={handlePanelMouseMove}
          onMouseLeave={handlePanelMouseLeave}
          className="relative flex flex-col justify-between overflow-hidden bg-[#0e262a] p-7 text-white sm:p-9 md:min-h-[540px] md:p-10"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)",
              backgroundSize: "32px 32px",
            }}
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full opacity-35 blur-3xl transition-transform duration-700"
            style={{
              background:
                "radial-gradient(circle, rgba(67, 83, 255, 0.32) 0%, rgba(229, 154, 84, 0.14) 55%, transparent 72%)",
              transform: `translate3d(${tilt.x * 1.4}px, ${tilt.y * 1.4}px, 0)`,
            }}
          />

          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center border border-white/25 bg-white/[0.04] font-mono text-[13px] font-semibold tracking-wider text-white">
                İB
              </div>
              <div>
                <div className="text-[15px] font-semibold tracking-[-0.01em] text-white">
                  İnşa Blog
                </div>
                <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/45">
                  PORTAL v2.6
                </div>
              </div>
            </div>

            <span className="hidden items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-white/45 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#e59a54]" />
              1:200
            </span>
          </div>

          <div className="relative z-10 my-7 flex items-center justify-center md:my-0">
            <svg
              viewBox="0 0 280 230"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="h-40 w-auto transition-transform duration-500 ease-out sm:h-48 md:h-56"
              style={{
                transform: `translate3d(${tilt.x * 0.7}px, ${tilt.y * 0.7}px, 0)`,
              }}
            >
              <g stroke="rgba(255,255,255,0.12)" strokeWidth="0.75" strokeDasharray="3 4">
                <line x1="22" y1="126" x2="258" y2="126" />
                <line x1="140" y1="20" x2="140" y2="212" />
                <line x1="56" y1="176" x2="224" y2="78" />
                <line x1="56" y1="78" x2="224" y2="176" />
              </g>

              <path
                d="M58 148 L140 194 L222 148"
                stroke="#e59a54"
                strokeWidth="1.45"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={styles.wireReveal}
              />
              <path
                d="M58 148 L140 102 L222 148"
                stroke="rgba(229,154,84,0.3)"
                strokeWidth="0.9"
                strokeDasharray="3 3"
              />

              <g
                stroke="rgba(245,245,241,0.78)"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={styles.wireReveal}
              >
                <polygon points="140,46 222,92 140,138 58,92" />
                <polygon
                  points="140,62 194,92 140,122 86,92"
                  stroke="rgba(245,245,241,0.52)"
                />
                <line x1="58" y1="92" x2="58" y2="148" />
                <line x1="140" y1="138" x2="140" y2="194" />
                <line x1="222" y1="92" x2="222" y2="148" />
                <line x1="140" y1="62" x2="140" y2="112" stroke="rgba(245,245,241,0.34)" />
                <line x1="86" y1="92" x2="86" y2="122" stroke="rgba(245,245,241,0.28)" />
                <line x1="194" y1="92" x2="194" y2="122" stroke="rgba(245,245,241,0.28)" />
                <polyline
                  points="58,120 140,166 222,120"
                  stroke="rgba(245,245,241,0.32)"
                  strokeWidth="0.9"
                />
              </g>

              <g fill="#7a8cff">
                <circle cx="140" cy="46" r="2.2" />
                <circle cx="58" cy="92" r="2.2" />
                <circle cx="222" cy="92" r="2.2" />
                <circle cx="140" cy="138" r="2.2" />
              </g>
              <g fill="#e59a54">
                <circle cx="140" cy="194" r="2.4" />
                <circle cx="58" cy="148" r="2" />
                <circle cx="222" cy="148" r="2" />
              </g>

              <text
                x="140"
                y="218"
                textAnchor="middle"
                fill="rgba(255,255,255,0.38)"
                fontSize="8.5"
                fontFamily="var(--font-mono), monospace"
                letterSpacing="2.2"
              >
                KOT ±0.00 · AKS A–D
              </text>
            </svg>
          </div>

          <div className="relative z-10 flex items-center gap-3 pt-2">
            <span className="h-[1px] w-7 bg-[#e59a54]/80" aria-hidden="true" />
            <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/65">
              MÜHENDİS &amp; MİMAR PORTALI
            </span>
          </div>
        </div>

        {/* SAĞ PANEL — Adım 1 (Sade Giriş) veya Adım 2 (4 Haneli E-posta Kodu) */}
        <div className="relative flex flex-col justify-center bg-white px-7 py-9 text-[#121212] sm:px-10 sm:py-11 md:px-12 md:py-12">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-4 top-4 h-3 w-3 border-r border-t border-[#dcdcd5]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-4 right-4 h-3 w-3 border-b border-r border-[#dcdcd5]"
          />

          {!otpChallenge ? (
            <>
              <div className="space-y-2">
                <div className="flex items-center gap-2.5">
                  <span className="h-[1px] w-5 bg-[#c58245]" aria-hidden="true" />
                  <span className="font-mono text-[10px] font-medium uppercase tracking-[0.22em] text-[#9b6b3c]">
                    ÖZEL ÇALIŞMA ALANI
                  </span>
                </div>

                <h1 className="text-[30px] font-semibold leading-[1.1] tracking-[-0.03em] text-[#0e262a] sm:text-[34px]">
                  Oturum aç
                </h1>
                <p className="text-[14px] leading-relaxed text-[#5c5c56]">
                  Portala devam etmek için bilgilerini gir.
                </p>
              </div>

              <form onSubmit={handleCredentialsSubmit} className="mt-7 space-y-5" noValidate>
                {reasonBanner && !error ? (
                  <div
                    role="status"
                    className="flex items-start gap-2.5 border border-amber-200 bg-amber-50/90 px-3.5 py-3 text-[12.5px] leading-relaxed text-amber-900"
                  >
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                    <span>{reasonBanner}</span>
                  </div>
                ) : null}

                {error ? (
                  <div
                    role="alert"
                    data-testid="login-error"
                    className="flex items-start gap-2.5 border border-red-200 bg-red-50/90 px-3.5 py-3 text-[13px] font-medium text-red-700"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                ) : null}

                <div className="space-y-1.5">
                  <label
                    htmlFor="login-username"
                    className="block text-[13px] font-medium text-[#2c2c2a]"
                  >
                    Kullanıcı adı
                  </label>
                  <div className="relative">
                    <User
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86867f]"
                      aria-hidden="true"
                    />
                    <input
                      ref={usernameRef}
                      id="login-username"
                      name="username"
                      type="text"
                      autoComplete={isNonAdminDraft ? "off" : "username"}
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      required
                      value={username}
                      onChange={(e) => {
                        setUsername(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Kullanıcı adı"
                      disabled={submitting}
                      className="h-11 w-full border border-[#d6d6ce] bg-[#fafaf8] pl-10 pr-3.5 text-[14px] text-[#121212] placeholder:text-[#a2a29a] transition-all duration-200 focus:border-[#0e262a] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0e262a]/12 disabled:opacity-60"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="login-password"
                      className="block text-[13px] font-medium text-[#2c2c2a]"
                    >
                      Şifre
                    </label>
                    {capsLockOn ? (
                      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#b8763e]">
                        Caps Lock açık
                      </span>
                    ) : null}
                  </div>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86867f]"
                      aria-hidden="true"
                    />
                    <input
                      id="login-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={isNonAdminDraft ? "off" : "current-password"}
                      required
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (error) setError(null);
                      }}
                      onKeyUp={handlePasswordKeyEvent}
                      onKeyDown={handlePasswordKeyEvent}
                      placeholder="••••"
                      disabled={submitting}
                      className="h-11 w-full border border-[#d6d6ce] bg-[#fafaf8] pl-10 pr-11 text-[14px] text-[#121212] placeholder:text-[#a2a29a] transition-all duration-200 focus:border-[#0e262a] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0e262a]/12 disabled:opacity-60"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Şifreyi gizle" : "Şifreyi göster"}
                      className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-[#787870] transition-colors hover:text-[#0e262a] focus-visible:outline-2 focus-visible:outline-[#4353ff] cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Yalnız admin için hatırla kutusu; diğer hesaplarda geçici oturum uyarısı */}
                {!isNonAdminDraft ? (
                  <label
                    htmlFor="login-remember"
                    className="group flex cursor-pointer items-start gap-3 pt-1 select-none"
                  >
                    <input
                      id="login-remember"
                      name="remember"
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      disabled={submitting}
                      className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#0e262a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4353ff]"
                    />
                    <span className="space-y-0.5">
                      <span className="block text-[13px] font-medium text-[#1e1e1c]">
                        Bu tarayıcıyı hatırla
                      </span>
                      <span className="block text-[12px] leading-snug text-[#73736b]">
                        Yönetici oturumu 180 gün boyunca açık kalır. Geçici hesaplar her çıkışta unutulur.
                      </span>
                    </span>
                  </label>
                ) : (
                  <div className="flex items-start gap-2.5 border border-[#e3e3dc] bg-[#fafaf8] px-3.5 py-2.5 text-[12px] leading-snug text-[#5c5c56]">
                    <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4353ff]" aria-hidden="true" />
                    <span>
                      <strong>Geçici oturum modu:</strong> Bu hesap tarayıcıda hatırlanmaz;
                      pencereyi kapattığında tekrar giriş ister.
                    </span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  data-testid="login-submit"
                  className="group mt-2 flex h-12 w-full items-center justify-center gap-2 bg-[#0e262a] px-5 text-[14px] font-medium text-white shadow-[0_14px_30px_-14px_rgba(14,38,42,0.7)] transition-all duration-200 hover:bg-[#14353b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4353ff] disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Kontrol ediliyor…</span>
                    </>
                  ) : (
                    <>
                      <span>Giriş yap</span>
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </>
                  )}
                </button>
              </form>
            </>
          ) : (
            /* ADIM 2: 4 HANELİ E-POSTA DOĞRULAMA EKRANI */
            <div data-testid="login-otp-step">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 border border-[#4353ff]/25 bg-[#eceeff] px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#4353ff]">
                    <KeyRound className="h-3 w-3" aria-hidden="true" />
                    4 HANELİ KOD
                  </span>
                  {otpChallenge.singleUse ? (
                    <span className="inline-flex items-center border border-amber-300 bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-amber-800">
                      TEK KULLANIMLIK
                    </span>
                  ) : null}
                </div>

                <h1 className="text-[28px] font-semibold leading-[1.1] tracking-[-0.03em] text-[#0e262a] sm:text-[32px]">
                  Girişi onayla
                </h1>

                <p className="text-[13.5px] leading-relaxed text-[#5c5c56]">
                  <strong>{otpChallenge.username}</strong> hesabı için 4 haneli doğrulama kodu{" "}
                  <span className="font-mono text-[12.5px] text-[#0e262a]">
                    {otpChallenge.maskedEmail}
                  </span>{" "}
                  adresine iletildi.
                </p>
              </div>

              {otpChallenge.delivery !== "email_sent" ? (
                <div
                  data-testid="otp-delivery-notice"
                  className="mt-4 flex items-start gap-2.5 border border-amber-200 bg-amber-50/90 px-3.5 py-3 text-[12px] leading-relaxed text-amber-900"
                >
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                  <span>
                    {otpChallenge.delivery === "provider_not_configured"
                      ? "E-posta gönderici henüz Vercel'de yapılandırılmamış. Yönetici hesabından /ayarlar paneline girerek aktif 4 haneli kodu anında görebilir veya e-posta gönderimini açabilirsin."
                      : "E-posta iletiminde gecikme oldu. Kodu tekrar gönderebilir veya yönetici /ayarlar panelindeki canlı kod kutusundan okuyabilirsin."}
                  </span>
                </div>
              ) : null}

              <form onSubmit={handleOtpSubmit} className="mt-6 space-y-5" noValidate>
                {error ? (
                  <div
                    role="alert"
                    data-testid="otp-error"
                    className="flex items-start gap-2.5 border border-red-200 bg-red-50/90 px-3.5 py-3 text-[13px] font-medium text-red-700"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                ) : null}

                {/* 4 ayrı haneli kod giriş kutuları */}
                <div>
                  <div className="mb-2 flex items-center justify-between text-[12px] text-[#66665f]">
                    <span>Doğrulama kodu</span>
                    <span className="font-mono text-[11px]">
                      {secondsLeft > 0 ? `Süre: ${formatCountdown(secondsLeft)}` : "Süre doldu"}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-3">
                    {otpDigits.map((digit, index) => (
                      <input
                        key={index}
                        ref={(el) => {
                          otpRefs.current[index] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        autoComplete={index === 0 ? "one-time-code" : "off"}
                        maxLength={4}
                        aria-label={`Kodun ${index + 1}. hanesi`}
                        data-testid={`otp-digit-${index}`}
                        value={digit}
                        onChange={(e) => handleOtpDigitChange(index, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(index, e)}
                        onPaste={handleOtpPaste}
                        disabled={submitting}
                        className="h-14 w-full border border-[#d6d6ce] bg-[#fafaf8] text-center font-mono text-2xl font-semibold text-[#0e262a] transition-all duration-150 focus:border-[#4353ff] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4353ff]/15 disabled:opacity-60"
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || otpDigits.join("").length !== 4}
                  data-testid="otp-submit"
                  className="group flex h-12 w-full items-center justify-center gap-2 bg-[#0e262a] px-5 text-[14px] font-medium text-white shadow-[0_14px_30px_-14px_rgba(14,38,42,0.7)] transition-all duration-200 hover:bg-[#4353ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4353ff] disabled:cursor-not-allowed disabled:opacity-55 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Doğrulanıyor…</span>
                    </>
                  ) : (
                    <>
                      <span>Kodu onayla ve gir</span>
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </>
                  )}
                </button>

                <div className="flex items-center justify-between pt-1 text-[12.5px]">
                  <button
                    type="button"
                    onClick={() => {
                      setOtpChallenge(null);
                      setOtpDigits(["", "", "", ""]);
                      setError(null);
                    }}
                    className="inline-flex items-center gap-1.5 text-[#5c5c56] transition-colors hover:text-[#0e262a] cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Geri dön</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResendCode}
                    disabled={resending || resendCooldown > 0}
                    className="inline-flex items-center gap-1.5 font-medium text-[#4353ff] transition-opacity hover:underline disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`}
                      aria-hidden="true"
                    />
                    <span>
                      {resendCooldown > 0
                        ? `Tekrar gönder (${resendCooldown}s)`
                        : "Kodu tekrar gönder"}
                    </span>
                  </button>
                </div>

                <p className="border-t border-[#ecece6] pt-3 text-[11.5px] leading-relaxed text-[#73736b]">
                  Bu oturum tarayıcıyı kapattığında veya siteden çıktığında otomatik silinir;
                  cihaz hatırlanmaz.
                </p>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
