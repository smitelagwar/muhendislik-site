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

export default function IngilizcePage() {
  return <EnglishApp />;
}
