import { EXTERIOR_POSTER } from './proje/mustafa-selvi/dis-cephe/cover';
import type { Metadata } from "next";
import { BelgeAccountProvider } from "@/components/belge-hesap/account-provider";
import { SahneCatalog } from "./sahne/sahne-catalog";
import { getKaraManifest } from "@/lib/sanal-tur/suheyla-kara/server";
import { assetUrl, routeFor } from "@/lib/sanal-tur/suheyla-kara/manifest";

import { getErbulutManifest } from "@/lib/sanal-tur/ihsan-erbulut/server";
import { assetUrl as erbulutAssetUrl, routeFor as erbulutRoute } from "@/lib/sanal-tur/ihsan-erbulut/manifest";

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

export default async function TourCatalogPage() {
  const [kara, erbulut] = await Promise.all([getKaraManifest().catch(() => null),getErbulutManifest().catch(() => null)]);
  const projectLink = kara ? {
    title: "Süheyla Kara",
    floor: "2. Kat / Tipik Kat",
    href: routeFor(),
    cover: assetUrl(kara.cover),
  } : undefined;
  return (
    <BelgeAccountProvider>
      <SahneCatalog projectLink={projectLink} additionalLinks={[{title:"Mustafa Selvi · Dış cephe",floor:"Bütün bina",detail:"Dört cephe, çatı ve zemin kat",href:"/sanal-tur/proje/mustafa-selvi/dis-cephe",cover:EXTERIOR_POSTER},...(erbulut ? [{title:"İhsan Erbulut",floor:"2. Normal Kat",href:erbulutRoute(),cover:erbulutAssetUrl(erbulut.cover)}] : [])]} />
    </BelgeAccountProvider>
  );
}
