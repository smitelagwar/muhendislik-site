"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, Compass, Loader2, ShieldCheck, UserCheck } from "lucide-react";
import {
  BelgeAccountProvider,
  useBelgeAccountOptional,
} from "@/components/belge-hesap/account-provider";

type JoinState = "checking" | "missing" | "auth_required" | "joining" | "error";

function JoinView() {
  const account = useBelgeAccountOptional()!;
  const [state, setState] = useState<JoinState>("checking");
  const [message, setMessage] = useState("Davet bağlantısı doğrulanıyor…");

  useEffect(() => {
    const abort = new AbortController();

    const run = async () => {
      const invite = new URLSearchParams(location.hash.slice(1)).get("davet");
      if (location.hash) {
        history.replaceState(null, "", location.pathname);
      }
      if (invite) {
        sessionStorage.setItem("tour-invite", invite);
      }
      const token = sessionStorage.getItem("tour-invite");

      // React 19 efekt içi senkron state güncellemesini önlemek için mikro görev sınırı
      await Promise.resolve();
      if (abort.signal.aborted) return;

      if (!token) {
        setState("missing");
        setMessage("Geçerli bir sanal tur davet bağlantısı bulunamadı.");
        return;
      }

      if (!account.user) {
        setState("auth_required");
        setMessage(
          "Bu davet bağlantısıyla yalnızca ilgili canlı tura sınırlı erişim sağlayabilirsin. Devam etmek için katılımcı hesabı aç veya giriş yap.",
        );
        return;
      }

      setState("joining");
      setMessage("Canlı sanal tur oturumuna bağlanılıyor…");

      try {
        const response = await fetch("/api/sanal-tur/canli/join", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ invite: token }),
          signal: abort.signal,
        });
        if (!response.ok) throw new Error("join_failed");
        const { id } = (await response.json()) as { id: string };
        sessionStorage.removeItem("tour-invite");
        location.replace("/sanal-tur/canli?id=" + encodeURIComponent(id));
      } catch {
        if (!abort.signal.aborted) {
          setState("error");
          setMessage(
            "Davet bağlantısı açılamadı. Süresi dolmuş, iptal edilmiş veya başka bir hesaba tanımlanmış olabilir.",
          );
        }
      }
    };

    void run();
    return () => abort.abort();
  }, [account.user]);

  return (
    <div
      className="flex min-h-[100dvh] w-full items-center justify-center px-4 py-10"
      style={{
        backgroundColor: "#f5f5f1",
        backgroundImage:
          "radial-gradient(circle at 1px 1px, #d3d3cb 1px, transparent 0)",
        backgroundSize: "18px 18px",
      }}
    >
      <div className="w-full max-w-md border border-[#dcdcd5] bg-white p-7 text-[#121212] shadow-[0_28px_64px_-34px_rgba(14,38,42,0.25)] sm:p-9">
        <div className="flex items-center justify-between border-b border-[#ecece6] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center bg-[#0e262a] font-mono text-xs font-semibold text-white">
              İB
            </span>
            <div>
              <div className="text-sm font-semibold text-[#0e262a]">İnşa Blog</div>
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#787870]">
                CANLI SANAL TUR DAVETİYESİ
              </div>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 border border-[#dcdcd5] bg-[#f5f5f1] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#5c5c56]">
            <ShieldCheck className="h-3 w-3 text-[#4353ff]" aria-hidden="true" />
            Sınırlı
          </span>
        </div>

        <div className="mt-6 space-y-3">
          <div className="flex h-11 w-11 items-center justify-center border border-[#dcdcd5] bg-[#fafaf8] text-[#0e262a]">
            {state === "checking" || state === "joining" ? (
              <Loader2 className="h-5 w-5 animate-spin text-[#4353ff]" aria-hidden="true" />
            ) : state === "auth_required" ? (
              <UserCheck className="h-5 w-5 text-[#0e262a]" aria-hidden="true" />
            ) : state === "missing" || state === "error" ? (
              <AlertCircle className="h-5 w-5 text-red-600" aria-hidden="true" />
            ) : (
              <Compass className="h-5 w-5 text-[#0e262a]" aria-hidden="true" />
            )}
          </div>

          <h1 className="text-xl font-semibold tracking-[-0.02em] text-[#0e262a]">
            {state === "auth_required"
              ? "Davetli Katılımı"
              : state === "joining"
                ? "Tura Bağlanılıyor"
                : state === "missing"
                  ? "Davet Bulunamadı"
                  : state === "error"
                    ? "Davet Doğrulanamadı"
                    : "Davet Kontrol Ediliyor"}
          </h1>

          <p className="text-sm leading-relaxed text-[#5c5c56]">{message}</p>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          {state === "auth_required" || state === "error" ? (
            <button
              type="button"
              onClick={account.openDialog}
              data-testid="tour-invite-account-btn"
              className="flex h-11 w-full items-center justify-center gap-2 bg-[#0e262a] px-4 text-sm font-medium text-white transition-colors hover:bg-[#14353b] cursor-pointer"
            >
              {account.user ? "Katılımcı Hesabını Değiştir" : "Katılımcı Girişi / Kayıt"}
            </button>
          ) : null}

          <Link
            href="/giris"
            className="flex h-10 w-full items-center justify-center border border-[#dcdcd5] bg-[#fafaf8] px-4 text-xs font-medium text-[#4a4a44] transition-colors hover:border-[#0e262a]/40 hover:text-[#0e262a]"
          >
            Portal Yönetici Girişi
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <BelgeAccountProvider>
      <JoinView />
    </BelgeAccountProvider>
  );
}
