import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getErbulutManifest } from "@/lib/sanal-tur/ihsan-erbulut/server";
import { PlanView } from "./plan-view";

export const metadata: Metadata = { title:"Taşıyıcı sistem · İhsan Erbulut" };
export default async function Page(){
  const manifest=await getErbulutManifest();
  if(!manifest)notFound();
  return <PlanView manifest={manifest}/>;
}
