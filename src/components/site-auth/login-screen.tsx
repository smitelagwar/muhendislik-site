"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Lock, User } from "lucide-react";
import styles from "./login-screen.module.css";

interface LoginScreenProps {
  nextPath: string;
}

export function LoginScreen({ nextPath }: LoginScreenProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const usernameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    usernameRef.current?.focus();
  }, []);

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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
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
          remember,
          next: nextPath,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        success?: boolean;
        error?: string;
        redirectTo?: string;
      };

      if (!response.ok || !payload.success) {
        setError(payload.error || "Kullanıcı adı veya şifre hatalı.");
        setShakeKey((k) => k + 1);
        setSubmitting(false);
        return;
      }

      const target = payload.redirectTo || "/";
      window.location.replace(target);
    } catch {
      setError("Sunucuya bağlanılamadı. Lütfen tekrar dene.");
      setShakeKey((k) => k + 1);
      setSubmitting(false);
    }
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
          {/* İnce pafta ızgarası */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)",
              backgroundSize: "32px 32px",
            }}
          />

          {/* Yumuşak üst-sol derinlik parıltısı */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full opacity-35 blur-3xl transition-transform duration-700"
            style={{
              background:
                "radial-gradient(circle, rgba(67, 83, 255, 0.32) 0%, rgba(229, 154, 84, 0.14) 55%, transparent 72%)",
              transform: `translate3d(${tilt.x * 1.4}px, ${tilt.y * 1.4}px, 0)`,
            }}
          />

          {/* Marka başlığı */}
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

          {/* İzometrik yapısal maket çizimi */}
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
              {/* Yardımcı eksen çizgileri */}
              <g stroke="rgba(255,255,255,0.12)" strokeWidth="0.75" strokeDasharray="3 4">
                <line x1="22" y1="126" x2="258" y2="126" />
                <line x1="140" y1="20" x2="140" y2="212" />
                <line x1="56" y1="176" x2="224" y2="78" />
                <line x1="56" y1="78" x2="224" y2="176" />
              </g>

              {/* Temel kotu vurgu çizgisi (sıcak bakır/kehribar) */}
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

              {/* Ana yapısal prizma dış çerçeve */}
              <g
                stroke="rgba(245,245,241,0.78)"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={styles.wireReveal}
              >
                {/* Üst döşeme dış kenar */}
                <polygon points="140,46 222,92 140,138 58,92" />
                {/* İç galeri boşluğu */}
                <polygon
                  points="140,62 194,92 140,122 86,92"
                  stroke="rgba(245,245,241,0.52)"
                />
                {/* Düşey kolon / cephe kenarları */}
                <line x1="58" y1="92" x2="58" y2="148" />
                <line x1="140" y1="138" x2="140" y2="194" />
                <line x1="222" y1="92" x2="222" y2="148" />
                {/* İç galeri düşey derinlik çizgileri */}
                <line
                  x1="140"
                  y1="62"
                  x2="140"
                  y2="112"
                  stroke="rgba(245,245,241,0.34)"
                />
                <line
                  x1="86"
                  y1="92"
                  x2="86"
                  y2="122"
                  stroke="rgba(245,245,241,0.28)"
                />
                <line
                  x1="194"
                  y1="92"
                  x2="194"
                  y2="122"
                  stroke="rgba(245,245,241,0.28)"
                />
                {/* Ara kat izi */}
                <polyline
                  points="58,120 140,166 222,120"
                  stroke="rgba(245,245,241,0.32)"
                  strokeWidth="0.9"
                />
              </g>

              {/* Mavi kopya düğüm noktaları */}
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

              {/* İnce mimari kot etiketi */}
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

          {/* Alt imza şeridi */}
          <div className="relative z-10 flex items-center gap-3 pt-2">
            <span className="h-[1px] w-7 bg-[#e59a54]/80" aria-hidden="true" />
            <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/65">
              MÜHENDİS &amp; MİMAR PORTALI
            </span>
          </div>
        </div>

        {/* SAĞ PANEL — Sade, Net Oturum Açma Formu */}
        <div className="relative flex flex-col justify-center bg-white px-7 py-9 text-[#121212] sm:px-10 sm:py-11 md:px-12 md:py-12">
          {/* Mimari köşe nişangâhları */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-4 top-4 h-3 w-3 border-r border-t border-[#dcdcd5]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-4 right-4 h-3 w-3 border-b border-r border-[#dcdcd5]"
          />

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

          <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
            {/* Hata bildirimi */}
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

            {/* Kullanıcı adı */}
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
                  autoComplete="username"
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

            {/* Şifre */}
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
                  autoComplete="current-password"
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

            {/* Bu tarayıcıyı hatırla */}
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
                  Oturumun 180 gün boyunca açık kalır. Ortak bilgisayardaysan bu seçeneği kaldır.
                </span>
              </span>
            </label>

            {/* Giriş butonu */}
            <button
              type="submit"
              disabled={submitting}
              data-testid="login-submit"
              className="group mt-2 flex h-12 w-full items-center justify-center gap-2 bg-[#0e262a] px-5 text-[14px] font-medium text-white shadow-[0_14px_30px_-14px_rgba(14,38,42,0.7)] transition-all duration-200 hover:bg-[#14353b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4353ff] disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Giriş yapılıyor…</span>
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
        </div>
      </div>
    </div>
  );
}
