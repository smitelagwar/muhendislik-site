import type { Metadata } from "next";
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from "next/font/google";
import { HomeAtmosphereProvider } from "@/components/home/home-atmosphere-provider";
import { HomeHeroSection } from "@/components/home/home-hero-section";
import { HomeNavbar } from "@/components/home/home-navbar";
import { JsonLd } from "@/components/seo/json-ld";
import { buildCollectionPageSchema, buildHomeMetadata } from "@/lib/seo";
import "./home.css";

const bricolageDisplay = Bricolage_Grotesque({
  subsets: ["latin", "latin-ext"],
  weight: ["700"],
  variable: "--font-hp-display",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500"],
  variable: "--font-hp-sans",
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
    <div className={`${bricolageDisplay.variable} ${plusJakartaSans.variable}`}>
      <JsonLd schema={schema} />
      <div
        data-home-atmosphere-root="true"
        data-home-atmosphere="crimson"
        className="hp-root flex min-h-[100dvh] flex-col transition-colors duration-500"
      >
        <HomeAtmosphereProvider />
        <HomeNavbar />
        <main
          id="main-content"
          tabIndex={-1}
          className="flex min-h-0 flex-1 flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] focus:outline-none md:pb-0"
        >
          <HomeHeroSection />
        </main>
      </div>
    </div>
  );
}
