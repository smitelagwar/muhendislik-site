"use client";

import Image from "next/image";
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

const SKETCH_SRC = "/home/colosseum-login-sketch.webp";
const SKETCH_WIDTH = 1016;
const SKETCH_HEIGHT = 676;

interface InspectionWaypoint {
  /** Kolezyum çizimi içindeki göreli merkez X (0..1) */
  rx: number;
  /** Kolezyum çizimi içindeki göreli merkez Y (0..1) */
  ry: number;
  /** İnceleme çerçevesi göreli genişlik */
  rw: number;
  /** İnceleme çerçevesi göreli yükseklik */
  rh: number;
  /** Gerçek Kolezyum yapı katmanı etiketi */
  zone: string;
  /** Gerçek Kolezyum yüksekliğine göre kot (0..48.5 m) */
  elevationM: number;
  /** Duraklama / inceleme süresi (ms) */
  dwellMs: number;
  /** Bu duraktan sonra kısa sönüp başka bölgede belirsin mi */
  breatheAfter?: boolean;
}

/**
 * Roma Kolezyumu'nun gerçek mimari katmanları (Attika IV, Korint III, Kırık Kesit,
 * İyonik II, Dorik Zemin Revakı, Valadier İç Halka) üzerinde otonom dolaşan odak noktaları.
 */
const COLOSSEUM_WAYPOINTS: InspectionWaypoint[] = [
  {
    rx: 0.29,
    ry: 0.27,
    rw: 0.22,
    rh: 0.22,
    zone: "ATTİKA · IV",
    elevationM: 42.4,
    dwellMs: 2800,
  },
  {
    rx: 0.31,
    ry: 0.46,
    rw: 0.23,
    rh: 0.23,
    zone: "KORİNT · III",
    elevationM: 31.2,
    dwellMs: 2700,
  },
  {
    rx: 0.47,
    ry: 0.58,
    rw: 0.23,
    rh: 0.24,
    zone: "KESİT GEÇİŞİ",
    elevationM: 22.8,
    dwellMs: 2900,
    breatheAfter: true,
  },
  {
    rx: 0.22,
    ry: 0.65,
    rw: 0.24,
    rh: 0.23,
    zone: "İYONİK · II",
    elevationM: 18.6,
    dwellMs: 2700,
  },
  {
    rx: 0.37,
    ry: 0.81,
    rw: 0.25,
    rh: 0.21,
    zone: "DORİK REVAK · I",
    elevationM: 6.4,
    dwellMs: 2800,
  },
  {
    rx: 0.59,
    ry: 0.72,
    rw: 0.22,
    rh: 0.23,
    zone: "İÇ HALKA",
    elevationM: 12.1,
    dwellMs: 2800,
    breatheAfter: true,
  },
];

function easeInOutQuart(t: number): number {
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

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

  // Tam ekran Kolezyum ve otonom mavi detay inceleyici referansları (sıfır re-render)
  const stageRef = useRef<HTMLDivElement | null>(null);
  const sketchImgRef = useRef<HTMLImageElement | null>(null);
  const zoneRef = useRef<HTMLSpanElement | null>(null);
  const coordRef = useRef<HTMLSpanElement | null>(null);
  const [sketchLoaded, setSketchLoaded] = useState(false);
  const [lensReady, setLensReady] = useState(false);

  const usernameRef = useRef<HTMLInputElement>(null);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([null, null, null, null]);

  // Form odağı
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
    const fallback = window.setTimeout(() => setSketchLoaded(true), 550);
    return () => window.clearTimeout(fallback);
  }, []);

  // Açılış tarama çizgisi biterken otonom inceleyiciyi başlat
  useEffect(() => {
    if (!sketchLoaded) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const delayMs = reduced ? 0 : 1080;
    const timer = window.setTimeout(() => setLensReady(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [sketchLoaded]);

  // Otonom Kolezyum mavi detay inceleme döngüsü (fare takibi yok, kendi kendine dolaşır ve inceler)
  useEffect(() => {
    if (!lensReady) return;
    const stage = stageRef.current;
    if (!stage) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const applyFrame = (
      rx: number,
      ry: number,
      rw: number,
      rh: number,
      alpha: number,
      zoneLabel: string,
      elevationM: number,
      scanning: boolean,
    ) => {
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const lx = rx * rect.width;
      const ly = ry * rect.height;
      const lw = Math.max(132, Math.min(312, rw * rect.width));
      const lh = Math.max(98, Math.min(234, rh * rect.height));

      stage.style.setProperty("--lx", `${lx.toFixed(1)}px`);
      stage.style.setProperty("--ly", `${ly.toFixed(1)}px`);
      stage.style.setProperty("--lw", `${lw.toFixed(1)}px`);
      stage.style.setProperty("--lh", `${lh.toFixed(1)}px`);
      stage.style.setProperty("--lens-alpha", alpha.toFixed(3));
      stage.dataset.scanning = scanning ? "true" : "false";

      if (zoneRef.current && zoneRef.current.textContent !== zoneLabel) {
        zoneRef.current.textContent = zoneLabel;
      }
      if (coordRef.current) {
        const nextText = `+${elevationM.toFixed(1)} m`;
        if (coordRef.current.textContent !== nextText) {
          coordRef.current.textContent = nextText;
        }
      }
    };

    if (reducedMotion) {
      const first = COLOSSEUM_WAYPOINTS[0];
      applyFrame(first.rx, first.ry, first.rw, first.rh, 1, first.zone, first.elevationM, false);
      const onResize = () =>
        applyFrame(first.rx, first.ry, first.rw, first.rh, 1, first.zone, first.elevationM, false);
      window.addEventListener("resize", onResize, { passive: true });
      return () => window.removeEventListener("resize", onResize);
    }

    type Phase = "dwell" | "glide" | "fade_out" | "rest" | "fade_in";
    let index = 0;
    let phase: Phase = "fade_in";
    let phaseStart = performance.now();
    let rafId: number | null = null;
    let pausedAt: number | null = null;

    const FADE_IN_MS = 650;
    const FADE_OUT_MS = 600;
    const REST_MS = 950;
    const GLIDE_MS = 1650;

    const tick = (now: number) => {
      const current = COLOSSEUM_WAYPOINTS[index];
      const nextIndex = (index + 1) % COLOSSEUM_WAYPOINTS.length;
      const next = COLOSSEUM_WAYPOINTS[nextIndex];
      const elapsed = now - phaseStart;

      if (phase === "fade_in") {
        const p = Math.min(1, elapsed / FADE_IN_MS);
        applyFrame(
          current.rx,
          current.ry,
          current.rw,
          current.rh,
          easeInOutQuart(p),
          current.zone,
          current.elevationM,
          false,
        );
        if (p >= 1) {
          phase = "dwell";
          phaseStart = now;
        }
      } else if (phase === "dwell") {
        // İnceleme sırasında çok hafif, zarif nefes alan odak kayması (±0.004)
        const breathe = Math.sin((elapsed / current.dwellMs) * Math.PI * 2) * 0.0035;
        applyFrame(
          current.rx + breathe,
          current.ry - breathe * 0.6,
          current.rw,
          current.rh,
          1,
          current.zone,
          current.elevationM,
          true,
        );
        if (elapsed >= current.dwellMs) {
          phase = current.breatheAfter ? "fade_out" : "glide";
          phaseStart = now;
        }
      } else if (phase === "glide") {
        const p = Math.min(1, elapsed / GLIDE_MS);
        const e = easeInOutQuart(p);
        const rx = current.rx + (next.rx - current.rx) * e;
        const ry = current.ry + (next.ry - current.ry) * e;
        const rw = current.rw + (next.rw - current.rw) * e;
        const rh = current.rh + (next.rh - current.rh) * e;
        const elev = current.elevationM + (next.elevationM - current.elevationM) * e;
        applyFrame(rx, ry, rw, rh, 1, p < 0.55 ? current.zone : next.zone, elev, false);
        if (p >= 1) {
          index = nextIndex;
          phase = "dwell";
          phaseStart = now;
        }
      } else if (phase === "fade_out") {
        const p = Math.min(1, elapsed / FADE_OUT_MS);
        applyFrame(
          current.rx,
          current.ry,
          current.rw,
          current.rh,
          1 - easeInOutQuart(p),
          current.zone,
          current.elevationM,
          false,
        );
        if (p >= 1) {
          index = nextIndex;
          phase = "rest";
          phaseStart = now;
        }
      } else if (phase === "rest") {
        applyFrame(
          current.rx,
          current.ry,
          current.rw,
          current.rh,
          0,
          current.zone,
          current.elevationM,
          false,
        );
        if (elapsed >= REST_MS) {
          phase = "fade_in";
          phaseStart = now;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        pausedAt = performance.now();
      } else if (rafId === null) {
        if (pausedAt !== null) {
          phaseStart += performance.now() - pausedAt;
          pausedAt = null;
        }
        rafId = requestAnimationFrame(tick);
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    rafId = requestAnimationFrame(tick);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [lensReady]);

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
      className={`${styles.loginSurface} relative flex min-h-[100dvh] w-full flex-col overflow-x-clip text-[#121212]`}
    >
      {/* MİNİMAL MARKA İMZASI (Yalnızca temiz logo + başlık) */}
      <header
        className={`${styles.brandEnter} relative z-20 flex w-full items-center px-5 pt-5 sm:px-8 sm:pt-7 lg:absolute lg:left-0 lg:top-0 lg:px-10 lg:pt-8`}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center bg-[#121212] font-mono text-[12px] font-semibold tracking-wider text-white">
            İB
          </div>
          <div className="leading-tight">
            <div
              className="text-[15px] font-semibold tracking-[-0.02em] text-[#121212]"
              style={{ fontFamily: "var(--font-login-heading), var(--font-login-sans), sans-serif" }}
            >
              İnşa Blog
            </div>
            <div className="text-[11px] font-medium tracking-[0.01em] text-[#6a6a63]">
              Mühendis &amp; Mimar Portalı
            </div>
          </div>
        </div>
      </header>

      {/* ANA TAM EKRAN MİMARİ SAHNE */}
      <div className="relative flex flex-1 flex-col justify-between lg:min-h-[100dvh] lg:justify-center">
        {/* DEVASA ANITSAL ROMA KOLEZYUMU + OTONOM MAVİ DETAY İNCELEYİCİSİ (stacking isolation yok -> mix-blend-multiply kusursuz kaynaşır) */}
        <div className="pointer-events-none relative w-full px-2 pt-2 sm:px-6 lg:absolute lg:inset-0 lg:flex lg:items-end lg:justify-start lg:px-0 lg:pb-[3vh] lg:pt-[6vh]">
          <div
            ref={stageRef}
            data-testid="login-blueprint-stage"
            data-loaded={sketchLoaded ? "true" : "false"}
            data-lens-ready={lensReady ? "true" : "false"}
            data-scanning="false"
            className={`${styles.sketchStage} relative mx-auto w-full max-w-[680px] select-none lg:mx-0 lg:-ml-[2.5vw] lg:w-[min(1540px,86vw)] lg:max-w-[min(1540px,calc(91dvh*1.503))]`}
            style={{ aspectRatio: `${SKETCH_WIDTH} / ${SKETCH_HEIGHT}` }}
          >
            {/* 1. Ana ultra-detaylı Roma Kolezyumu el çizimi — kâğıda kesintisiz kaynaşır */}
            <div className={`${styles.sketchReveal} relative h-full w-full mix-blend-multiply`}>
              <Image
                ref={sketchImgRef}
                src={SKETCH_SRC}
                alt="Roma Kolezyumu mimari el çizimi perspektifi"
                width={SKETCH_WIDTH}
                height={SKETCH_HEIGHT}
                priority
                unoptimized
                draggable={false}
                onLoad={() => setSketchLoaded(true)}
                className="block h-full w-full select-none object-contain"
              />

              {/* 2. Otonom elektrik mavisi inceleme katmanı */}
              <div aria-hidden="true" className={styles.lensLayer}>
                <div className="relative isolate h-full w-full bg-white">
                  <Image
                    src={SKETCH_SRC}
                    alt=""
                    width={SKETCH_WIDTH}
                    height={SKETCH_HEIGHT}
                    unoptimized
                    draggable={false}
                    className="block h-full w-full select-none object-contain"
                  />
                  <div className="absolute inset-0 bg-[#4353ff] mix-blend-lighten" />
                  <div className={`${styles.blueDots} absolute inset-0 opacity-70`} />
                </div>
              </div>
            </div>

            {/* 3. İlk açılışta alttan üste taranan elektrik mavisi ışık çizgisi */}
            <div aria-hidden="true" className={styles.sketchScan} />

            {/* 4. Otonom mimari inceleme nişangâhı */}
            <div aria-hidden="true" className={styles.lensFrame}>
              {/* 4 keskin elektrik mavisi köşe */}
              <span className="absolute left-0 top-0 h-4 w-4 border-l-[1.5px] border-t-[1.5px] border-[#4353ff]" />
              <span className="absolute right-0 top-0 h-4 w-4 border-r-[1.5px] border-t-[1.5px] border-[#4353ff]" />
              <span className="absolute bottom-0 left-0 h-4 w-4 border-b-[1.5px] border-l-[1.5px] border-[#4353ff]" />
              <span className="absolute bottom-0 right-0 h-4 w-4 border-b-[1.5px] border-r-[1.5px] border-[#4353ff]" />

              {/* İnce çerçeve kılavuzu */}
              <span className="absolute inset-0 border border-[#4353ff]/20" />

              {/* Duraklamada süzülen ince tarama çizgisi */}
              <div className={styles.inspectBeamWrap}>
                <div className={styles.inspectBeam} />
              </div>

              {/* Merkez hassas nişangâh */}
              <span className="absolute left-1/2 top-1/2 h-px w-3.5 -translate-x-1/2 -translate-y-1/2 bg-[#4353ff]/75" />
              <span className="absolute left-1/2 top-1/2 h-3.5 w-px -translate-x-1/2 -translate-y-1/2 bg-[#4353ff]/75" />

              {/* Sol üst yapı katmanı */}
              <span
                ref={zoneRef}
                data-testid="login-blueprint-zone"
                className="absolute left-2 top-2 rounded-[2px] bg-[#f5f5f1]/90 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-[#4353ff] backdrop-blur-[2px]"
              >
                ATTİKA · IV
              </span>

              {/* Sağ alt gerçek yapı kotu */}
              <span
                ref={coordRef}
                data-testid="login-blueprint-coordinates"
                className="absolute bottom-2 right-2 rounded-[3px] bg-[#4353ff] px-2 py-0.5 font-mono text-[9.5px] font-medium tracking-[0.06em] text-white shadow-[0_6px_16px_-4px_rgba(67,83,255,0.5)]"
              >
                +42.4 m
              </span>
            </div>
          </div>
        </div>

        {/* SAĞDA SADE, RAFİNE VE HIZLI GİRİŞ KARTI */}
        <div className="relative z-10 mx-auto flex w-full max-w-[1640px] flex-1 items-center justify-center px-5 pb-10 pt-4 sm:px-8 lg:justify-end lg:px-14 lg:py-8">
          <div
            key={shakeKey > 0 ? `card-${shakeKey}` : "card-initial"}
            className={`relative w-full max-w-[408px] border border-[#dcdcd4] bg-white/92 p-7 shadow-[0_32px_80px_-34px_rgba(18,18,18,0.22),0_2px_10px_rgba(18,18,18,0.04)] backdrop-blur-md sm:p-8 ${
              shakeKey > 0 ? styles.cardShake : styles.cardEnter
            }`}
          >
            {/* Üst ince mavi vurgu çizgisi */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#4353ff]"
            />

            {!otpChallenge ? (
              <div className={styles.stepEnter}>
                <div className="space-y-1.5">
                  <h1
                    className="text-[28px] font-semibold leading-[1.1] tracking-[-0.03em] text-[#121212] sm:text-[31px]"
                    style={{
                      fontFamily:
                        "var(--font-login-heading), var(--font-login-sans), sans-serif",
                    }}
                  >
                    Oturum aç
                  </h1>
                  <p className="text-[13.5px] leading-relaxed text-[#62625b]">
                    Devam etmek için hesap bilgilerini gir.
                  </p>
                </div>

                <form onSubmit={handleCredentialsSubmit} className="mt-6 space-y-4" noValidate>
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
                    className="group mt-1 flex h-11.5 w-full items-center justify-center gap-2 rounded-[6px] bg-[#121212] px-5 text-[14px] font-medium text-white shadow-[0_14px_30px_-14px_rgba(18,18,18,0.65)] transition-all duration-200 hover:bg-[#4353ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4353ff] disabled:cursor-not-allowed disabled:opacity-65 cursor-pointer"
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
                    className="text-[27px] font-semibold leading-[1.08] tracking-[-0.03em] text-[#121212] sm:text-[30px]"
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
                        ? "E-posta gönderici henüz yapılandırılmamış. Yönetici hesabından /ayarlar paneline girerek aktif 4 haneli kodu anında görebilirsin."
                        : "E-posta iletiminde gecikme oldu. Kodu tekrar gönderebilir veya yönetici /ayarlar panelinden okuyabilirsin."}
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
                    className="group flex h-11.5 w-full items-center justify-center gap-2 rounded-[6px] bg-[#121212] px-5 text-[14px] font-medium text-white shadow-[0_14px_30px_-14px_rgba(18,18,18,0.65)] transition-all duration-200 hover:bg-[#4353ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4353ff] disabled:cursor-not-allowed disabled:opacity-55 cursor-pointer"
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
