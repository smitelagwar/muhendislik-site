import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Box, HardHat, Zap } from "lucide-react";
import { notFound } from "next/navigation";
import { getErbulutManifest } from "@/lib/sanal-tur/ihsan-erbulut/server";
import { assetUrl, routeFor, titleByMode } from "@/lib/sanal-tur/ihsan-erbulut/manifest";
import styles from "../suheyla-kara/kara.module.css";

export const metadata: Metadata = {
  title: "Sanal Tur · İhsan Erbulut",
  description: "İhsan Erbulut projesinin ikinci normal katında iç mekân, şantiye ve elektrik turu.",
  alternates: { canonical: "/sanal-tur/proje/ihsan-erbulut" },
};

const tours = [
  { mode: "normal", note: "Bitmiş yüzeyler, mobilyalar ve günlük yaşam", Icon: Box },
  { mode: "santiye", note: "Betonarme taşıyıcılar ve kaplama öncesi yapı", Icon: HardHat },
  { mode: "elektrik", note: "Kuvvetli akım, zayıf akım ve aydınlatma noktaları", Icon: Zap },
] as const;

export default async function Page() {
  const manifest = await getErbulutManifest();
  if (!manifest) notFound();
  return (
    <main className={styles.project}>
      <Link href="/sanal-tur" prefetch={false} className={styles.projectBack}><ArrowLeft size={17} /> Tüm turlar</Link>
      <div className={styles.coverFrame}>
        {/* The release cover is rendered from the delivered Blender scene. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={assetUrl(manifest.cover)} alt="İhsan Erbulut projesinin render görseli" fetchPriority="high" className={styles.cover} />
        <div className={styles.coverText}>
          <p className={styles.overline}>İnşa · Sanal tur</p>
          <h1>İhsan Erbulut</h1>
          <p>2. Normal Kat</p>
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
      <details className={styles.projectNote}><summary>Model ve pafta notları</summary><p>+5,80 m kotundaki ikinci kat modellenmiştir: D11–D14 ve ortak hol. Kirişlerin döşeme altına göre sarkması 35 cm’dir. P217 ve P220 perde sınırlarında iki pafta yaklaşık 10 cm ayrıldığı için statik kontur kullanılmıştır. D14 banyo kapısının sembolü, açıklığın bölme duvarına oturması için 20 cm hizalanmıştır.</p><p>Mobilya ve yüzey seçimleri görselleştirme önerisidir. Elektrik turundaki şematik gösterim uygulama projesi değildir. Dört yatak odasında paftadaki priz, TV ve veri çıkışları gardırop arkasına denk gelir; bu 12 nokta taşınmadan gösterilmiştir. Dış görünüm temsildir; parsel fotoğrafı değildir.</p></details>
    </main>
  );
}
