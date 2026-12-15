import type { Metadata } from "next";
import { SozlesmeStudio } from "@/components/sozlesme-studio";
import { BelgeStudioPageShell } from "@/components/belge-studio-page-shell";
import { BELGE_STUDIO_ROUTE_TITLES } from "@/lib/belge-studio-routes";
import { buildSeoMetadata } from "@/lib/seo";

export const metadata: Metadata = buildSeoMetadata({
  title: "Yapım İşleri Şantiye Şefliği Hizmet Sözleşmesi | İMO",
  description:
    "İMO TS.01.01.00 tip sözleşmesinin 21 alanını doldurun. Taraflar, işyeri, ücret ve sözleşme tarihini girin; canlı PDF önizleyin ve doğrudan indirin.",
  pathname: "/belgeler/yapim-isleri-santiye-sefligi-hizmet-sozlesmesi",
});

export default function SozlesmePage() {
  return (
    <BelgeStudioPageShell title={BELGE_STUDIO_ROUTE_TITLES["/belgeler/yapim-isleri-santiye-sefligi-hizmet-sozlesmesi"]}>
      <SozlesmeStudio documentId="yapim-isleri-santiye-sefligi-hizmet-sozlesmesi" />
    </BelgeStudioPageShell>
  );
}
