import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Box, HardHat, Zap } from "lucide-react";
import { notFound } from "next/navigation";
import { getKaraManifest } from "@/lib/sanal-tur/suheyla-kara/server";
import { assetUrl, routeFor, titleByMode } from "@/lib/sanal-tur/suheyla-kara/manifest";
import styles from "./kara.module.css";

export const metadata: Metadata = {
  title: "Sanal Tur · Süheyla Kara",
  description: "Süheyla Kara projesinin tipik ikinci katında iç mekân, şantiye ve elektrik turu.",
  alternates: { canonical: "/sanal-tur/proje/suheyla-kara" },
};

const tours = [
  { mode: "normal", note: "Bitmiş yüzeyler, mobilyalar ve günlük yaşam", Icon: Box },
  { mode: "santiye", note: "Betonarme taşıyıcılar ve kaplama öncesi yapı", Icon: HardHat },
  { mode: "elektrik", note: "Kuvvetli akım, zayıf akım ve aydınlatma noktaları", Icon: Zap },
] as const;

export default async function Page() {
  const manifest = await getKaraManifest();
  if (!manifest) notFound();
  return (
    <main className={styles.project}>
      <Link href="/sanal-tur" prefetch={false} className={styles.projectBack}><ArrowLeft size={17} /> Tüm turlar</Link>
      <div className={styles.coverFrame}>
        {/* The release cover is rendered from the delivered Blender scene. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={assetUrl(manifest.cover)} alt="Süheyla Kara projesinin render görseli" fetchPriority="high" className={styles.cover} />
        <div className={styles.coverText}>
          <p className={styles.overline}>İnşa · Sanal tur</p>
          <h1>Süheyla Kara</h1>
          <p>2. Kat / Tipik Kat</p>
        </div>
      </div>
      <div className={styles.tourCards} aria-label="Tur türleri">
        {tours.map(({ mode, note, Icon }, index) => (
          <Link prefetch={false} href={routeFor(mode)} className={styles.tourCard} key={mode}>
            <span><Icon size={18} /> 0{index + 1}<ArrowUpRight className={styles.cardArrow} size={17} /></span>
            <strong>{titleByMode[mode]}</strong><span>{note}</span>
          </Link>
        ))}
      </div>
      <p className={styles.projectNote}>Mobilya ve yüzey seçimleri görselleştirme önerisidir. Elektrik turundaki şematik gösterim uygulama projesi değildir.</p>
    </main>
  );
}
