import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BelgeAccountProvider } from "@/components/belge-hesap/account-provider";
import { findProjectBySlug } from "@/lib/sanal-tur/catalog";
import { ProjeClient } from "./proje-client";
import styles from "../../sahne.module.css";

export default async function ProjePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const project = findProjectBySlug(slug);

  if (!project) {
    return (
      <main
        className={styles.sahne}
        style={{
          justifyContent: "center",
          alignItems: "center",
          textAlign: "center",
          gap: 18,
        }}
      >
        <h1 className={styles.modalTitle}>Proje bulunamadı</h1>
        <p className={styles.modalText} style={{ maxWidth: 440, margin: 0 }}>
          Aradığınız proje adresi (“{slug}”) katalogda yer almıyor veya
          kaldırılmış olabilir.
        </p>
        <Link
          prefetch={false}
          href="/sanal-tur"
          className={styles.primary}
          style={{ height: 50, gap: 12 }}
        >
          <ArrowLeft size={18} strokeWidth={1.8} />
          Kataloğa dön
        </Link>
      </main>
    );
  }

  const pick = (key: string) => {
    const val = query[key];
    return typeof val === "string" ? val : Array.isArray(val) ? val[0] : undefined;
  };

  return (
    <BelgeAccountProvider>
      <ProjeClient
        project={project}
        modeParam={pick("mod")}
        roomParam={pick("oda")}
        versionParam={pick("surum")}
        compareParam={pick("karsilastir")}
      />
    </BelgeAccountProvider>
  );
}
