import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getKaraManifest } from "@/lib/sanal-tur/suheyla-kara/server";
import { PlanView } from "./plan-view";

export const metadata: Metadata = { title:"Taşıyıcı sistem · Süheyla Kara" };
export default async function Page(){
  const manifest=await getKaraManifest();
  if(!manifest)notFound();
  return <PlanView manifest={manifest}/>;
}
