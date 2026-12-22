"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { DeferredCommandPalette } from "@/components/deferred-command-palette";

const BackToTop = dynamic(() => import("@/components/back-to-top").then((module) => module.BackToTop), { ssr: false });
const BottomNav = dynamic(() => import("@/components/bottom-nav").then((module) => module.BottomNav), { ssr: false });

export function GlobalOverlays() {
  const pathname = usePathname();
  const isDocumentWorkspace = pathname === "/dokumantasyon" || pathname.startsWith("/dokumantasyon/");
  const isBelgeStudio = pathname.startsWith("/belgeler/");
  const isHsynCadWorkspace = pathname === "/kategori/araclar/hsyncad";
  const isIrregularityStudio = pathname === "/kategori/araclar/duzensizlik-simulatoru";
  const isEnglishStudio = pathname === "/ingilizce" || pathname.startsWith("/ingilizce/");
  const isImmersiveWorkspace =
    isDocumentWorkspace || isBelgeStudio || isHsynCadWorkspace || isIrregularityStudio || isEnglishStudio || pathname === "/3d-kutuphane";

  const isHomePage = pathname === "/";

  return (
    <>
      {!isImmersiveWorkspace && <BottomNav />}
      {!isImmersiveWorkspace && !isHomePage && <BackToTop />}
      {!isEnglishStudio && <DeferredCommandPalette key={pathname} />}
      <div id="dok-overlay-root" />
    </>
  );
}
