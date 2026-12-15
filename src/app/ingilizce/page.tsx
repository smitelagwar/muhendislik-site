import type { Metadata } from "next";
import { EnglishApp } from "@/components/ingilizce/english-app";
import { buildSeoMetadata } from "@/lib/seo";

export const metadata: Metadata = buildSeoMetadata({
  title: "İngilizce | Kelime Kartları (CEFR A1–C2, Phrasal Verbs, Eşdizimler)",
  description:
    "9.452 kayıtlık CEFR A1–C2 kelime hazinesi, phrasal verbs, gündelik kalıplar, doğal eşdizimler ve yatay kart kaydırma ile sade İngilizce çalışma uygulaması.",
  pathname: "/ingilizce",
  keywords: [
    "ingilizce kelime çalışma",
    "CEFR A1 C2 kelimeler",
    "phrasal verbs",
    "ingilizce eşdizimler",
    "ingilizce flashcards",
  ],
});

interface IngilizcePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * Portal adaptörü: giriş kararı (karşılama ekranı mı, doğrudan uygulama mı) URL'den
 * alınır. Next.js SSR'da tarayıcı URL'i bulunmadığı için sorgu sunucuda çözülür ve
 * `initialSearch` olarak aşağı verilir. Böylece sunucu HTML'i ile ilk istemci
 * render'ı birebir aynı olur: hydration uyuşmazlığı, deep-link'te karşılama ekranı
 * flaşı ve giriş animasyonunun yeniden oynatılması ortadan kalkar (ADR-061).
 */
export default async function IngilizcePage({ searchParams }: IngilizcePageProps) {
  const params = await searchParams;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") {
      query.set(key, value);
    } else if (Array.isArray(value)) {
      for (const item of value) query.append(key, item);
    }
  }
  return <EnglishApp initialSearch={query.toString()} />;
}
