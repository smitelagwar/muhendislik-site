import type { Metadata } from "next";
import Viewer from "./viewer";
import { EXTERIOR_POSTER } from "./cover";

const title = "Mustafa Selvi · Dış cephe";
const description = "Pembe bitmiş cepheyi dört yönden dolaşın; konut girişini, üç dükkânı, balkonları ve çatıyı yakından inceleyin.";
const url = "/sanal-tur/proje/mustafa-selvi/dis-cephe";
const image = {url: EXTERIOR_POSTER, width: 1200, height: 750, alt:"Mustafa Selvi binasının pembe dış cephesi, balkonları ve çatısı"};
export const metadata: Metadata = {
 title, description, alternates: {canonical:url},
 openGraph: {type:"website", locale:"tr_TR", title, description, url, images:[image]},
 twitter: {card:"summary_large_image", title, description, images:[image]},
};
export default function Page(){return <Viewer/>;}
