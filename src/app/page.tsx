import type { Metadata } from "next";
import { Instrument_Sans, Urbanist } from "next/font/google";
import { HomeHeroSection } from "@/components/home/home-hero-section";
import { HomeNavbar } from "@/components/home/home-navbar";
import { HomePortalSheet } from "@/components/home/home-portal-sheet";
import { JsonLd } from "@/components/seo/json-ld";
import { buildCollectionPageSchema, buildHomeMetadata } from "@/lib/seo";
import "./home.css";

const instrumentSans = Instrument_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-arch-heading",
  display: "swap",
});

const urbanist = Urbanist({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-arch-sans",
  display: "swap",
});

export const metadata: Metadata = buildHomeMetadata();

export default function Home() {
  const schema = buildCollectionPageSchema({
    title: "İnşaat mühendisliği ve mimarlık için teknik çalışma alanı",
    description:
      "Mühendis ve mimarlar için hesaplamalar, yapısal araçlar, yönetmelik içerikleri ve teknik uygulama rehberleri.",
    pathname: "/",
    items: [
      { name: "İnşaat hesaplamaları", href: "/hesaplamalar" },
      { name: "Yapısal araçlar", href: "/kategori/araclar" },
      { name: "Deprem ve yönetmelikler", href: "/kategori/deprem-yonetmelik" },
      { name: "Belgeler ve şablonlar", href: "/belgeler" },
      { name: "3D Kütüphane", href: "/3d-kutuphane" },
      { name: "Sanal Tur", href: "/sanal-tur" },
      { name: "İngilizce Stüdyosu", href: "/ingilizce" },
      { name: "Dokümantasyon arşivi", href: "/dokumantasyon" },
    ],
  });

  return (
    <div
      className={`${instrumentSans.variable} ${urbanist.variable} arch-home flex min-h-[100dvh] flex-col`}
    >
      <JsonLd schema={schema} />
      <HomeNavbar />
      <main
        id="main-content"
        tabIndex={-1}
        className="flex min-h-0 flex-1 flex-col pb-[calc(4.5rem+env(safe-area-inset-bottom))] focus:outline-none md:pb-0"
      >
        <HomeHeroSection />
        <HomePortalSheet />
      </main>
    </div>
  );
}
