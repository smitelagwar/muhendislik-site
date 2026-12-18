"use client";
import { useEffect, useState } from "react";
import "../sanal-tur.css";
import {
  BelgeAccountProvider,
  useBelgeAccountOptional,
} from "@/components/belge-hesap/account-provider";

function Join() {
  const account = useBelgeAccountOptional()!;
  const [message, setMessage] = useState("Davet kontrol ediliyor…");
  useEffect(() => {
    const invite = new URLSearchParams(location.hash.slice(1)).get("davet");
    history.replaceState(null, "", location.pathname);
    if (invite) sessionStorage.setItem("tour-invite", invite);
    const token = sessionStorage.getItem("tour-invite");
    if (!token) {
      setMessage("Davet bulunamadı.");
      return;
    }
    if (!account.user) {
      setMessage("Davet için giriş yapın veya kayıt olun.");
      return;
    }
    const abort = new AbortController();
    fetch("/api/sanal-tur/canli/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ invite: token }),
      signal: abort.signal,
    })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const { id } = await r.json();
        sessionStorage.removeItem("tour-invite");
        location.replace("/sanal-tur/canli?id=" + encodeURIComponent(id));
      })
      .catch(() => {
        if (!abort.signal.aborted)
          setMessage("Davet açılamadı. Hesabı veya bağlantıyı kontrol edin.");
      });
    return () => abort.abort();
  }, [account.user]);
  return (
    <main className="p-10">
      <p>{message}</p>
      <button onClick={account.openDialog}>Hesap</button>
    </main>
  );
}
export default function Page() {
  return (
    <BelgeAccountProvider>
      <Join />
    </BelgeAccountProvider>
  );
}
