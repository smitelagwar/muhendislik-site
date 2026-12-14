"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";

const origin = "https://mimarkatalog-3d.pages.dev";

export default function Library() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const url = new URL(origin);
    for (const [key, value] of new URLSearchParams(location.search)) {
      if (["studio", "view"].includes(key) && /^[a-z0-9_-]{1,150}$/i.test(value)) url.searchParams.set(key, value);
    }
    const timer = setTimeout(() => setSlow(true), 18000);
    function ready(event: MessageEvent) {
      if (event.origin === origin && event.source === frame.current?.contentWindow && event.data === "mk-ready") {
        clearTimeout(timer);
        setSlow(false);
      }
    }
    window.addEventListener("message", ready);
    if (frame.current) frame.current.src = url.href;
    return () => {
      clearTimeout(timer);
      window.removeEventListener("message", ready);
    };
  }, []);

  return (
    <div className="flex h-dvh flex-col bg-white text-zinc-900">
      <nav className="flex h-10 shrink-0 items-center justify-between border-b border-zinc-200 px-4 text-xs font-medium">
        <Link href="/" className="flex items-center gap-2 hover:underline"><ArrowLeft size={15} /> Ana sayfa</Link>
        <a href={origin} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:underline">Ayrı sekmede aç <ExternalLink size={14} /></a>
      </nav>
      {slow && <div role="status" className="bg-amber-50 p-3 text-center text-sm">Kütüphaneden yanıt bekleniyor. <button className="underline" onClick={() => location.reload()}>Yeniden dene</button></div>}
      <iframe ref={frame} title="MimarKatalog 3D Kütüphane" allow="fullscreen; clipboard-write" className="w-full min-h-0 flex-1 border-0" />
    </div>
  );
}
