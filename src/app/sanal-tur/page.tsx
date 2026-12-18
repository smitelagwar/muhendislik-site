import type { Metadata } from "next";
import { BelgeAccountProvider } from "@/components/belge-hesap/account-provider";
import { SahneCatalog } from "./sahne/sahne-catalog";

export const metadata: Metadata = {
  title: "Mustafa Selvi | Sanal Tur",
  description:
    "Mustafa Selvi projesinin ikinci katındaki altı daireyi kat planından seçin, orijinali gezin, kendi düzeninizi oluşturun veya canlı tura katılın.",
  alternates: { canonical: "/sanal-tur" },
  openGraph: {
    title: "Mustafa Selvi · Sanal Tur",
    images: ["/selvi/Salon.webp"],
  },
};

export default function TourCatalogPage() {
  return (
    <BelgeAccountProvider>
      <SahneCatalog />
    </BelgeAccountProvider>
  );
}
