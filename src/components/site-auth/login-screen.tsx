"use client";

import Image from "next/image";
import {
  useCallback,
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
  ArrowUpRight,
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

const SKETCH_SRC = "/home/architectural-colonnade-sketch.webp";
const DESKTOP_LENS_W = 310;
const DESKTOP_LENS_H = 232;
const MOBILE_LENS_W = 192;
const MOBILE_LENS_H = 144;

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

  // Adım 2: Yalnızca e-posta doğrulamalı hesaplar (hsyn, hsyn1 vb.) için 4 haneli kod
  const [otpChallenge, setOtpChallenge] = useState<OtpChallengeState | null>(null);
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", ""]);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resending, setResending] = useState(false);

  // Mavi kopya (blueprint) çizim ve 60 FPS GPU mercek durumu
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const sketchImgRef = useRef<HTMLImageElement | null>(null);
  const coordRef = useRef<HTMLSpanElement | null>(null);
  const [sketchLoaded, setSketchLoaded] = useState(false);
  const [lensReady, setLensReady] = useState(false);

  const targetRef = useRef({ x: 0, y: 0, initialized: false });
  const currentRef = useRef({ x: 0, y: 0 });
  const sizeRef = useRef({ w: DESKTOP_LENS_W, h: DESKTOP_LENS_H });
  const rafRef = useRef<number | null>(null);

  const usernameRef = useRef<HTMLInputElement>(null);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([null, null, null, null]);

  // Form odagi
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

  // Önbellekten anında gelen görselde onLoad kaçırılmaması için kesin kontrol
  useEffect(() => {
    const img = sketchImgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      const frameId = requestAnimationFrame(() => setSketchLoaded(true));
      return () => cancelAnimationFrame(frameId);
    }
    // Emniyet zaman aşımı: görsel yükleme olayı gecikse bile çizimi görünür tut
    const fallback = window.setTimeout(() => setSketchLoaded(true), 600);
    return () => window.clearTimeout(fallback);
  }, []);

  const applyLensVars = useCallback(
    (x: number, y: number, rectW: number, rectH: number) => {
      const el = stageRef.current;
      if (!el) return;
      el.style.setProperty("--lx", `${x.toFixed(1)}px`);
      el.style.setProperty("--ly", `${y.toFixed(1)}px`);
      el.style.setProperty("--lw", `${sizeRef.current.w}px`);
      el.style.setProperty("--lh", `${sizeRef.current.h}px`);

      if (coordRef.current && rectW > 0 && rectH > 0) {
        const metersX = Math.max(0, Math.min(188, (x / rectW) * 188));
        const metersH = Math.max(0, Math.min(48.5, (1 - y / rectH) * 48.5));
        coordRef.current.textContent = `X ${metersX.toFixed(1)} m  H ${metersH.toFixed(1)} m`;
      }
    },
    [],
  );

  const syncDefaultFocus = useCallback(() => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const isCompact = window.innerWidth < 768;
    sizeRef.current = isCompact
      ? { w: MOBILE_LENS_W, h: MOBILE_LENS_H }
      : { w: DESKTOP_LENS_W, h: DESKTOP_LENS_H };

    if (!targetRef.current.initialized) {
      // Kemerli cephenin sol-orta odak noktası (sağdaki giriş paftasıyla çakışmaz)
      const initX = rect.width * 0.36;
      const initY = rect.height * 0.5;
      targetRef.current = { x: initX, y: initY, initialized: true };
      currentRef.current = { x: initX, y: initY };
    }
    applyLensVars(currentRef.current.x, currentRef.current.y, rect.width, rect.height);
  }, [applyLensVars]);

  // Tarama çizgisi biterken mavi kopya merceğini yumuşakça devreye al
  useEffect(() => {
    if (!sketchLoaded) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const delayMs = reduced ? 0 : 1020;
    const timer = window.setTimeout(() => {
      syncDefaultFocus();
      setLensReady(true);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [sketchLoaded, syncDefaultFocus]);

  useEffect(() => {
    syncDefaultFocus();
    const onResize = () => syncDefaultFocus();
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("resize", onResize);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [syncDefaultFocus]);

  const scheduleTick = useCallback(() => {
    if (rafRef.current !== null) return;
    const step = () => {
      const el = stageRef.current;
      if (!el) {
        rafRef.current = null;
        return;
      }
      const rect = el.getBoundingClientRect();
      const dx = targetRef.current.x - currentRef.current.x;
      const dy = targetRef.current.y - currentRef.current.y;

      currentRef.current.x += dx * 0.18;
      currentRef.current.y += dy * 0.18;

      applyLensVars(currentRef.current.x, currentRef.current.y, rect.width, rect.height);

      if (Math.abs(dx) > 0.25 || Math.abs(dy) > 0.25) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        currentRef.current.x = targetRef.current.x;
        currentRef.current.y = targetRef.current.y;
        applyLensVars(currentRef.current.x, currentRef.current.y, rect.width, rect.height);
        rafRef.current = null;
      }
    };
    rafRef.current = requestAnimationFrame(step);
  }, [applyLensVars]);

  const updatePointerTarget = useCallback(
    (clientX: number, clientY: number) => {
      const el = stageRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const marginX = Math.min(sizeRef.current.w * 0.28, rect.width * 0.25);
      const marginY = Math.min(sizeRef.current.h * 0.28, rect.height * 0.25);
      const clampedX = Math.max(marginX, Math.min(rect.width - marginX, clientX - rect.left));
      const clampedY = Math.max(marginY, Math.min(rect.height - marginY, clientY - rect.top));

      targetRef.current = { x: clampedX, y: clampedY, initialized: true };
      if (!lensReady && sketchLoaded) setLensReady(true);
      scheduleTick();
    },
    [lensReady, sketchLoaded, scheduleTick],
  );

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
      onPointerMove={(event) => {
        if (event.pointerType === "touch") return;
        const card = cardRef.current;
        if (card && card.contains(event.target as Node)) return;
        updatePointerTarget(event.clientX, event.clientY);
      }}
      className={`${styles.loginSurface} relative flex min-h-[100dvh] w-full flex-col justify-between overflow-x-hidden text-[#121212]`}
    >
      {/* ÜST MİNİMAL MİMARİ BAR */}
      <header
        className={`${styles.topBarEnter} relative z-20 mx-auto flex w-full max-w-[1440px] items-center justify-between px-5 pt-5 sm:px-8 sm:pt-7 lg:px-12`}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center border border-[#121212] bg-[#121212] font-mono text-[12px] font-semibold tracking-wider text-white">
            İB
          </div>
          <div>
            <div
              className="text-[15px] font-semibold tracking-[-0.02em] text-[#121212]"
              style={{ fontFamily: "var(--font-login-heading), var(--font-login-sans), sans-serif" }}
            >
              İnşa Blog
            </div>
            <div className="font-mono text-[9.5px] uppercase tracking-[0.22em] text-[#66665f]">
              MÜHENDİS &amp; MİMAR PORTALI
            </div>
          </div>
        </div>

        <div className="hidden items-center gap-2.5 border border-[#dcdcd5] bg-white/75 px-3 py-1.5 backdrop-blur-sm sm:inline-flex">
          <span className="h-1.5 w-1.5 rounded-full bg-[#4353ff]" aria-hidden="true" />
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#5c5c56]">
            ÖZEL ÇALIŞMA ALANI · 1:200
          </span>
        </div>
      </header>

      {/* ANA SAHNE — SOL/ALT ANITSAL MİMARİ ÇİZİM & MAVİ KOPYA MERCEĞİ + SAĞDA GİRİŞ PAFTASI */}
      <div className="relative flex flex-1 flex-col justify-between lg:justify-center">
        {/* Etkileşimli anıtsal el çizimi + mavi kopya merceği (masaüstünde tam sahneye yaslı, mobilde formun altında) */}
        <div className="pointer-events-none order-2 mt-4 w-full overflow-hidden lg:pointer-events-auto lg:absolute lg:inset-x-0 lg:bottom-0 lg:order-none lg:mt-0">
          <div className="mx-auto w-full max-w-[1540px]">
            <div
              className={`${styles.hintEnter} mb-2 hidden pl-12 lg:flex lg:items-center lg:gap-2`}
            >
              <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#787870]">
                ( MAVİ KOPYAYI GÖRMEK İÇİN ÇİZİM ÜZERİNDE GEZİN )
              </span>
            </div>

            <div
              ref={stageRef}
              data-testid="login-blueprint-stage"
              data-loaded={sketchLoaded ? "true" : "false"}
              data-lens-ready={lensReady ? "true" : "false"}
              onPointerDown={(event) => {
                if (event.pointerType === "touch") {
                  updatePointerTarget(event.clientX, event.clientY);
                }
              }}
              className={`${styles.sketchStage} pointer-events-auto relative -ml-[10%] w-[132%] select-none sm:-ml-[6%] sm:w-[116%] lg:-ml-[6%] lg:w-[82%] xl:w-[78%]`}
            >
              {/* 1. Ana el çizimi katmanı — mix-blend-multiply ile kâğıt nokta ızgarasına kesintisiz kaynaşır */}
              <div className={`${styles.sketchReveal} relative w-full mix-blend-multiply`}>
                <Image
                  ref={sketchImgRef}
                  src={SKETCH_SRC}
                  alt="El çizimi klasik kemerli mimari yapı perspektifi"
                  width={1344}
                  height={756}
                  priority
                  unoptimized
                  draggable={false}
                  onLoad={() => setSketchLoaded(true)}
                  className="block h-auto w-full select-none"
                />

                {/* 2. İmleç takipli elektrik mavisi mavi kopya (blueprint) katmanı */}
                <div aria-hidden="true" className={styles.lensLayer}>
                  <div className="relative isolate h-full w-full bg-white">
                    <Image
                      src={SKETCH_SRC}
                      alt=""
                      width={1344}
                      height={756}
                      unoptimized
                      draggable={false}
                      className="block h-auto w-full select-none"
                    />
                    <div className="absolute inset-0 bg-[#4353ff] mix-blend-lighten" />
                    <div className={`${styles.blueDots} absolute inset-0 opacity-70`} />
                  </div>
                </div>
              </div>

              {/* 3. İlk açılışta alttan üste taranan elektrik mavisi ışık çizgisi */}
              <div aria-hidden="true" className={styles.sketchScan} />

              {/* 4. CAD Nişangâh Çerçevesi (4 L-köşe + merkez artısı + DETAY A + canlı X/H koordinatı) */}
              <div aria-hidden="true" className={styles.lensFrame}>
                <span className="absolute left-0 top-0 h-4 w-4 border-l-[1.5px] border-t-[1.5px] border-[#4353ff]" />
                <span className="absolute right-0 top-0 h-4 w-4 border-r-[1.5px] border-t-[1.5px] border-[#4353ff]" />
                <span className="absolute bottom-0 left-0 h-4 w-4 border-b-[1.5px] border-l-[1.5px] border-[#4353ff]" />
                <span className="absolute bottom-0 right-0 h-4 w-4 border-b-[1.5px] border-r-[1.5px] border-[#4353ff]" />

                <span className="absolute inset-0 border border-[#4353ff]/20" />

                <span className="absolute left-1/2 top-1/2 h-px w-4 -translate-x-1/2 -translate-y-1/2 bg-[#4353ff]/80" />
                <span className="absolute left-1/2 top-1/2 h-4 w-px -translate-x-1/2 -translate-y-1/2 bg-[#4353ff]/80" />

                <span className="absolute left-2.5 top-2 font-mono text-[9.5px] font-medium uppercase tracking-[0.16em] text-[#4353ff]">
                  DETAY A, 1:200
                </span>

                <span
                  ref={coordRef}
                  data-testid="login-blueprint-coordinates"
                  className="absolute bottom-2 right-2 rounded-[3px] bg-[#4353ff] px-2 py-0.5 font-mono text-[10px] font-medium tracking-[0.06em] text-white shadow-[0_6px_16px_-4px_rgba(67,83,255,0.55)]"
                >
                  X 67.7 m  H 24.3 m
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ÖN PLAN — SAĞDA SADE, KESKİN BEYAZ MİMARİ GİRİŞ PAFTASI */}
        <div className="relative z-10 order-1 mx-auto flex w-full max-w-[1440px] flex-1 items-center justify-center px-5 py-6 sm:px-8 lg:order-none lg:justify-end lg:px-12 lg:py-8">
          <div
            ref={cardRef}
            key={shakeKey > 0 ? `card-${shakeKey}` : "card-initial"}
            className={`relative w-full max-w-[440px] border border-[#dcdcd5] bg-white/95 p-7 shadow-[0_28px_72px_-32px_rgba(18,18,18,0.22),0_2px_8px_rgba(18,18,18,0.04)] backdrop-blur-md sm:p-9 ${
              shakeKey > 0 ? styles.cardShake : styles.cardEnter
            }`}
          >
            {/* Üst elektrik mavisi ince mimari vurgu çizgisi */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#4353ff]"
            />
            {/* 4 teknik pafta köşe nişangâhı */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-3 h-2.5 w-2.5 border-l border-t border-[#4353ff]/45"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-3 h-2.5 w-2.5 border-r border-t border-[#4353ff]/45"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-3 left-3 h-2.5 w-2.5 border-b border-l border-[#dcdcd5]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-3 right-3 h-2.5 w-2.5 border-b border-r border-[#dcdcd5]"
            />

            {!otpChallenge ? (
              <div className={styles.stepEnter}>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="h-[1px] w-4 bg-[#4353ff]" aria-hidden="true" />
                      <span className="font-mono text-[10px] font-medium uppercase tracking-[0.22em] text-[#4353ff]">
                        GİRİŞ KAPISI
                      </span>
                    </div>
                    <span className="font-mono text-[10px] tracking-[0.14em] text-[#86867f]">
                      PAFTA 00
                    </span>
                  </div>

                  <h1
                    className="text-[30px] font-semibold leading-[1.08] tracking-[-0.03em] text-[#121212] sm:text-[34px]"
                    style={{
                      fontFamily:
                        "var(--font-login-heading), var(--font-login-sans), sans-serif",
                    }}
                  >
                    Oturum aç
                  </h1>
                  <p className="text-[14px] leading-relaxed text-[#5c5c56]">
                    Portala devam etmek için bilgilerini gir.
                  </p>
                </div>

                <form onSubmit={handleCredentialsSubmit} className="mt-6 space-y-4.5" noValidate>
                  {reasonBanner && !error ? (
                    <div
                      role="status"
                      className="flex items-start gap-2.5 border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-amber-900"
                    >
                      <ShieldAlert
                        className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
                        aria-hidden="true"
                      />
                      <span>{reasonBanner}</span>
                    </div>
                  ) : null}

                  {error ? (
                    <div
                      role="alert"
                      data-testid="login-error"
                      className="flex items-start gap-2.5 border border-red-200 bg-red-50/90 px-3.5 py-2.5 text-[13px] font-medium text-red-700"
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
                        className="h-11 w-full border border-[#d6d6ce] bg-[#fafaf8] pl-10 pr-3.5 text-[14px] text-[#121212] placeholder:text-[#a2a29a] transition-colors duration-150 focus:border-[#4353ff] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4353ff]/14 disabled:opacity-60"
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
                        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#4353ff]">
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
                        className="h-11 w-full border border-[#d6d6ce] bg-[#fafaf8] pl-10 pr-11 text-[14px] text-[#121212] placeholder:text-[#a2a29a] transition-colors duration-150 focus:border-[#4353ff] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4353ff]/14 disabled:opacity-60"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Şifreyi gizle" : "Şifreyi göster"}
                        className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-[#787870] transition-colors hover:text-[#121212] focus-visible:outline-2 focus-visible:outline-[#4353ff] cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Yalnız admin için hatırla kutusu; diğer hesaplarda geçici oturum bilgisi */}
                  {!isNonAdminDraft ? (
                    <label
                      htmlFor="login-remember"
                      className="group flex cursor-pointer items-start gap-3 pt-0.5 select-none"
                    >
                      <input
                        id="login-remember"
                        name="remember"
                        type="checkbox"
                        checked={remember}
                        onChange={(e) => setRemember(e.target.checked)}
                        disabled={submitting}
                        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#121212] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4353ff]"
                      />
                      <span className="space-y-0.5">
                        <span className="block text-[13px] font-medium text-[#1e1e1c]">
                          Bu tarayıcıyı hatırla
                        </span>
                        <span className="block text-[12px] leading-snug text-[#73736b]">
                          Yönetici oturumu 180 gün açık kalır. Geçici hesaplar her çıkışta unutulur.
                        </span>
                      </span>
                    </label>
                  ) : (
                    <div className="flex items-start gap-2.5 border border-[#4353ff]/20 bg-[#eceeff]/55 px-3.5 py-2.5 text-[12px] leading-snug text-[#2c2c2a]">
                      <Clock
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4353ff]"
                        aria-hidden="true"
                      />
                      <span>
                        <strong>Geçici oturum:</strong> Tarayıcı kapandığında otomatik unutulur ve
                        4 haneli e-posta doğrulaması ister.
                      </span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    data-testid="login-submit"
                    className="group mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-[6px] bg-[#121212] px-5 text-[14px] font-medium text-white shadow-[0_14px_30px_-14px_rgba(18,18,18,0.65)] transition-all duration-200 hover:bg-[#4353ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4353ff] disabled:cursor-not-allowed disabled:opacity-65 cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Kontrol ediliyor…</span>
                      </>
                    ) : (
                      <>
                        <span>Giriş yap</span>
                        <ArrowUpRight
                          className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </>
                    )}
                  </button>
                </form>
              </div>
            ) : (
              /* ADIM 2: 4 HANELİ E-POSTA DOĞRULAMA EKRANI */
              <div data-testid="login-otp-step" className={styles.stepEnter}>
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

                  <h1
                    className="text-[28px] font-semibold leading-[1.08] tracking-[-0.03em] text-[#121212] sm:text-[32px]"
                    style={{
                      fontFamily:
                        "var(--font-login-heading), var(--font-login-sans), sans-serif",
                    }}
                  >
                    Girişi onayla
                  </h1>

                  <p className="text-[13.5px] leading-relaxed text-[#5c5c56]">
                    <strong>{otpChallenge.username}</strong> hesabı için 4 haneli doğrulama kodu{" "}
                    <span className="font-mono text-[12.5px] text-[#121212]">
                      {otpChallenge.maskedEmail}
                    </span>{" "}
                    adresine gönderildi.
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
                      className="flex items-start gap-2.5 border border-red-200 bg-red-50/90 px-3.5 py-2.5 text-[13px] font-medium text-red-700"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{error}</span>
                    </div>
                  ) : null}

                  <div>
                    <div className="mb-2 flex items-center justify-between text-[12px] text-[#66665f]">
                      <span>Doğrulama kodu</span>
                      <span className="font-mono text-[11px] text-[#4353ff]">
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
                          className="h-14 w-full border border-[#d6d6ce] bg-[#fafaf8] text-center font-mono text-2xl font-semibold text-[#121212] transition-colors duration-150 focus:border-[#4353ff] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4353ff]/15 disabled:opacity-60"
                        />
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || otpDigits.join("").length !== 4}
                    data-testid="otp-submit"
                    className="group flex h-12 w-full items-center justify-center gap-2 rounded-[6px] bg-[#121212] px-5 text-[14px] font-medium text-white shadow-[0_14px_30px_-14px_rgba(18,18,18,0.65)] transition-all duration-200 hover:bg-[#4353ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4353ff] disabled:cursor-not-allowed disabled:opacity-55 cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Doğrulanıyor…</span>
                      </>
                    ) : (
                      <>
                        <span>Kodu onayla ve gir</span>
                        <ArrowUpRight
                          className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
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
                      className="inline-flex items-center gap-1.5 text-[#5c5c56] transition-colors hover:text-[#121212] cursor-pointer"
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
    </div>
  );
}
