import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isMode, titleByMode } from "@/lib/sanal-tur/suheyla-kara/manifest";
import { getKaraManifest } from "@/lib/sanal-tur/suheyla-kara/server";
import { Tour } from "../tour";

export const dynamicParams = false;
export const generateStaticParams = () => [{ mode: "normal" }, { mode: "santiye" }, { mode: "elektrik" }];

export async function generateMetadata({ params }: { params: Promise<{ mode: string }> }): Promise<Metadata> {
  const { mode } = await params;
  if (!isMode(mode)) notFound();
  return { title: titleByMode[mode] + " · Süheyla Kara" };
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ mode: string }>;
  searchParams: Promise<{ oda?: string | string[] }>;
}) {
  const [{ mode }, { oda }, manifest] = await Promise.all([params, searchParams, getKaraManifest()]);
  if (!manifest || !isMode(mode)) notFound();
  const initial = manifest.rooms.find((r) => typeof oda === "string" && r.id === oda) ??
    manifest.rooms.find((r) => r.id === manifest.entryRoom)!;
  return <Tour key={mode} mode={mode} manifest={manifest} initial={initial} />;
}
