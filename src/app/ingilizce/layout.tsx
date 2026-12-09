import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { buildSeoMetadata } from "@/lib/seo";
import "./ingilizce.css";

const baseSeo = buildSeoMetadata({
  title: "İngilizce | Kelime Kartları (CEFR A1–C2, Phrasal Verbs, Eşdizimler)",
  description:
    "9.452 kayıtlık CEFR A1–C2 kelime hazinesi, phrasal verbs, gündelik kalıplar, doğal eşdizimler ve çevrimdışı sesli çalışma uygulaması.",
  pathname: "/ingilizce",
  keywords: [
    "ingilizce kelime çalışma",
    "CEFR A1 C2 kelimeler",
    "phrasal verbs",
    "ingilizce eşdizimler",
    "çevrimdışı sesli ingilizce",
    "ingilizce flashcards",
  ],
});

/** Nested metadata & viewport: PWA installation is scoped cleanly to /ingilizce. */
export const metadata: Metadata = {
  ...baseSeo,
  manifest: "/ingilizce-pwa.webmanifest",
  applicationName: "İngilizce Kelime Kartları",
  icons: {
    apple: [
      { url: "/ingilizce-pwa-icon/180", sizes: "180x180", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "İngilizce",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f2ec" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a09" },
  ],
};

export default function IngilizceLayout({ children }: { children: ReactNode }) {
  return (
    <div className="ingilizce-scope h-full w-full overflow-hidden">
      {children}
    </div>
  );
}
