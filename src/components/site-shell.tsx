"use client";

import { useEffect, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { GlobalOverlays } from "@/components/global-overlays";
import { SiteAuthSync } from "@/components/site-auth/site-auth-sync";
import styles from "@/components/hsyncad/immersive-shell.module.css";

const Navbar = dynamic(() => import("@/components/navbar").then((m) => m.Navbar), {
  ssr: true,
});
const BelgeAccountProvider = dynamic(
  () => import("@/components/belge-hesap/account-provider").then((m) => m.BelgeAccountProvider),
  { ssr: true },
);
const Toaster = dynamic(() => import("sonner").then((m) => m.Toaster), {
  ssr: false,
});

/** Layouts persist across navigation; the chrome decision must follow the current route. */
export function SiteShell({ children, footer }: { children: ReactNode; footer: ReactNode }) {
  const pathname = usePathname();
  const { resolvedTheme } = useTheme();
  const toasterTheme = resolvedTheme === "light" ? "light" : "dark";
  const isEnglishStudio =
    pathname === "/ingilizce" || pathname.startsWith("/ingilizce/");
  const toaster = (
    <Toaster
      position="top-center"
      offset={{ top: 72 }}
      mobileOffset={{ top: 64 }}
      richColors
      theme={toasterTheme}
      toastOptions={
        isEnglishStudio
          ? {
              // Kaynak AI Studio toast stili: mobilde opak yüzey, masaüstünde blur.
              className:
                "rounded-2xl bg-card/95 md:backdrop-blur-xl shadow-lg border border-border/70",
            }
          : undefined
      }
    />
  );

  useEffect(() => {
    if (pathname !== "/") {
      delete document.documentElement.dataset.homeAtmosphere;
    }
  }, [pathname]);
  if (pathname === "/giris" || pathname === "/kayit") {
    return (
      <>
        {children}
        {toaster}
      </>
    );
  }

  if (pathname === "/") {
    return (
      <>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-[#4353ff] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-lg"
        >
          Ana içeriğe atla
        </a>
        {children}
        <GlobalOverlays />
        <SiteAuthSync />
        {toaster}
      </>
    );
  }

  if (
    pathname === "/3d-kutuphane" ||
    pathname === "/sanal-tur" ||
    pathname.startsWith("/sanal-tur/") ||
    pathname.startsWith("/b/") ||
    pathname.startsWith("/p/")
  ) {
    return (
      <>
        <main id="main-content" tabIndex={-1} className="min-h-screen focus:outline-none">
          {children}
        </main>
        <SiteAuthSync />
        {toaster}
      </>
    );
  }

  if (pathname === "/kategori/araclar/duzensizlik-simulatoru") {
    return (
      <>
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-cyan-400 focus:px-4 focus:py-2 focus:font-bold focus:text-black">Ana içeriğe atla</a>
        <main id="main-content" tabIndex={-1} data-testid="irregularity-app-shell" className="h-[100dvh] overflow-hidden focus:outline-none">{children}</main>
        <GlobalOverlays />
        {toaster}
      </>
    );
  }

  if (pathname === "/kategori/araclar/hsyncad") {
    return (
      <>
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-amber-500 focus:px-4 focus:py-2 focus:font-bold focus:text-black focus:shadow-lg">
          Ana içeriğe atla
        </a>
        <main id="main-content" tabIndex={-1} data-testid="hsyncad-app-shell" className={`${styles.viewport} focus:outline-none`}>
          {children}
        </main>
        <GlobalOverlays />
        {toaster}
      </>
    );
  }

  // Dokümantasyon ve İngilizce çalışma alanları: sayfa dıştan kaydırılmaz.
  // Yükseklik viewport'a sabitlenir; kaydırma yalnızca iç panellerde olur.
  if (pathname === "/dokumantasyon" || isEnglishStudio) {
    return (
      <>
        <div className="flex h-[100dvh] flex-col overflow-hidden" data-english-studio={isEnglishStudio || undefined}>
          <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-amber-500 focus:px-4 focus:py-2 focus:font-bold focus:text-black focus:shadow-lg">
            Ana içeriğe atla
          </a>
          {!isEnglishStudio && <Navbar />}
          <main id="main-content" tabIndex={-1} className="min-h-0 flex-1 overflow-hidden focus:outline-none">
            {children}
          </main>
        </div>
        <GlobalOverlays />
        <SiteAuthSync />
        {toaster}
      </>
    );
  }

  const shell = (
    <>
      <div className="flex min-h-screen flex-col">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-amber-500 focus:px-4 focus:py-2 focus:font-bold focus:text-black focus:shadow-lg">
          Ana içeriğe atla
        </a>
        <Navbar />
        <main id="main-content" tabIndex={-1} className="flex-grow focus:outline-none">{children}</main>
        {footer}
      </div>
      <GlobalOverlays />
      <SiteAuthSync />
      {toaster}
    </>
  );
  return pathname.startsWith("/belgeler") ? <BelgeAccountProvider>{shell}</BelgeAccountProvider> : shell;
}
