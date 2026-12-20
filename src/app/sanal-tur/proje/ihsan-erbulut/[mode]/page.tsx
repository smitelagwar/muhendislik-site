import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { assetUrl, isMode, titleByMode } from "@/lib/sanal-tur/ihsan-erbulut/manifest";
import { getErbulutManifest } from "@/lib/sanal-tur/ihsan-erbulut/server";
import { Tour } from "../tour";

export const dynamicParams = false;
export const generateStaticParams = () => [{ mode: "normal" }, { mode: "santiye" }, { mode: "elektrik" }];

export async function generateMetadata({ params }: { params: Promise<{ mode: string }> }): Promise<Metadata> {
  const { mode } = await params;
  if (!isMode(mode)) notFound();
  return { title: titleByMode[mode] + " · İhsan Erbulut" };
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ mode: string }>;
  searchParams: Promise<{ oda?: string | string[] }>;
}) {
  const [{ mode }, { oda }, manifest] = await Promise.all([params, searchParams, getErbulutManifest()]);
  if (!manifest || !isMode(mode)) notFound();
  const initial = manifest.rooms.find((r) => typeof oda === "string" && r.id === oda) ??
    manifest.rooms.find((r) => r.id === manifest.entryRoom)!;
  const primary = mode === "normal" ? manifest.assets.shell : manifest.assets.structure;
  const roomAsset = mode === "normal" ? manifest.furnitureSectors?.[initial.unit] : undefined;
  return <>
    {/* Fetch only the first real scene while the client WebGL renderer is loading. */}
    <link rel="preload" as="fetch" href={assetUrl(primary)} crossOrigin="anonymous" fetchPriority="low" />
    {roomAsset && <link rel="preload" as="fetch" href={assetUrl(roomAsset)} crossOrigin="anonymous" fetchPriority="low" />}
    <Tour key={mode} mode={mode} manifest={manifest} initial={initial} />
  </>;
}
