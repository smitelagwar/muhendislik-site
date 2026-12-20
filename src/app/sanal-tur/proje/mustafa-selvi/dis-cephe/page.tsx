import type { Metadata } from "next";
import Viewer from "./viewer";

export const metadata: Metadata = {
 title: "Mustafa Selvi · Dış cephe",
 description: "Binayı çatıdan sokak hizasına, dört cephesi ve zemin katıyla inceleyin.",
 alternates: { canonical: "/sanal-tur/proje/mustafa-selvi/dis-cephe" },
};

export default function Page(){return <Viewer/>;}