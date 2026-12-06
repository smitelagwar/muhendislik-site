import type { Metadata } from "next";
import { EnglishStudio } from "@/components/ingilizce/english-studio";
import { buildSeoMetadata } from "@/lib/seo";

export const metadata: Metadata = buildSeoMetadata({
  title: "İngilizce Stüdyosu | CEFR A1–C2, Phrasal Verbs & Akıllı Tekrar",
  description:
    "9.452 kayıtlık CEFR A1–C2 kelime hazinesi, phrasal verbs, gündelik kalıplar, doğal eşdizimler, sesli telaffuz ve aralıklı tekrar (SRS) çalışma stüdyosu.",
  pathname: "/ingilizce",
  keywords: [
    "ingilizce kelime çalışma",
    "CEFR A1 C2 kelimeler",
    "phrasal verbs",
    "ingilizce eşdizimler",
    "aralıklı tekrar SRS",
    "ingilizce flashcards",
  ],
});

export default function IngilizcePage() {
  return <EnglishStudio />;
}
