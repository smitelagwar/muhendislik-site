import type { Metadata } from "next";
import { BelgeAccountProvider } from "@/components/belge-hesap/account-provider";
import Interior from "./interior";
import "./sanal-tur.css";
import rooms from "../../../public/selvi/rooms.json";

export const metadata: Metadata = {
  title: "Mustafa Selvi | 3B Sanal Tur",
  description:
    "Mustafa Selvi projesinin ikinci katındaki altı daireyi kat planından seçin ve odalarda serbestçe yürüyün.",
  alternates: { canonical: "/sanal-tur" },
  openGraph: {
    title: "Mustafa Selvi · Sanal Tur",
    images: ["/selvi/Salon.webp"],
  },
};

export default function TourPage() {
  return <BelgeAccountProvider><Interior rooms={rooms} /></BelgeAccountProvider>;
}
