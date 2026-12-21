"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Share2 } from "lucide-react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { SiteSessionControls } from "@/components/site-auth/site-session-controls";

const LiveSearch = dynamic(
  () => import("@/components/live-search").then((module) => module.LiveSearch),
  { ssr: false },
);
const MobileMenu = dynamic(
  () => import("@/components/mobile-menu").then((module) => module.MobileMenu),
  {
    ssr: false,
    loading: () => <div className="h-10 w-10 rounded-md border border-border" aria-hidden />,
  },
);
const ModeToggle = dynamic(
  () => import("@/components/mode-toggle").then((module) => module.ModeToggle),
  {
    ssr: false,
    loading: () => <div className="h-10 w-[84px] rounded-full border border-border bg-card" aria-hidden />,
  },
);
const BelgeAccountTrigger = dynamic(
  () => import("@/components/belge-hesap/account-trigger").then((module) => module.BelgeAccountTrigger),
  { ssr: false },
);
const SharePopup = dynamic(
  () => import("@/components/share-popup").then((module) => module.SharePopup),
  { ssr: false },
);

export function NavbarActions() {
  const pathname = usePathname();
  const [shareOpen, setShareOpen] = useState(false);
  const isTool =
    pathname.startsWith("/kategori/araclar") ||
    pathname.startsWith("/araclar") ||
    pathname.startsWith("/hesaplamalar");
  const isCategory = pathname.startsWith("/kategori") && !isTool;
  const isEnglishStudio = pathname === "/ingilizce" || pathname.startsWith("/ingilizce/");
  const isAdminSettings = pathname === "/ayarlar" || pathname.startsWith("/ayarlar/");
  const isArticle =
    pathname !== "/" &&
    !isTool &&
    !isCategory &&
    !isEnglishStudio &&
    !isAdminSettings &&
    pathname.length > 1;

  return (
    <div className="flex items-center gap-3">
      <LiveSearch />

      {isArticle ? (
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="İçeriği paylaş"
            onClick={() => setShareOpen(true)}
            className="hidden gap-2 text-sm font-semibold text-muted-foreground hover:text-amber-700 dark:hover:text-amber-300 sm:flex"
          >
            <Share2 className="h-4 w-4" />
            Paylaş
          </Button>
        </div>
      ) : null}

      <div className="hidden h-6 w-px bg-border sm:block" />

      <div className="flex items-center gap-2.5">
        <ModeToggle />
        {pathname === "/belgeler" ? <BelgeAccountTrigger variant="navbar" /> : null}
        <SiteSessionControls variant="navbar" />
        <div className="xl:hidden">
          <MobileMenu key={pathname} />
        </div>
      </div>

      {shareOpen ? <SharePopup open={shareOpen} onOpenChange={setShareOpen} /> : null}
    </div>
  );
}
