"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import { HomeMobileNavDrawer } from "@/components/home/home-mobile-nav-drawer";
import { HomeSearchButton } from "@/components/home/home-search-button";
import { SiteLogoutButton } from "@/components/site-auth/site-logout-button";

const DESKTOP_NAV_LINKS = [
  { id: "deprem-yonetmelik", label: "Mevzuat", href: "/kategori/deprem-yonetmelik" },
  { id: "hesaplamalar", label: "Hesaplamalar", href: "/hesaplamalar" },
  { id: "araclar", label: "Araçlar", href: "/kategori/araclar" },
  { id: "belgeler", label: "Belgeler", href: "/belgeler" },
  { id: "3d-kutuphane", label: "3D Kütüphane", href: "/3d-kutuphane" },
  { id: "sanal-tur", label: "Sanal Tur", href: "/sanal-tur" },
  { id: "ingilizce", label: "İngilizce", href: "/ingilizce" },
  { id: "dokumantasyon", label: "Dokümantasyon", href: "/dokumantasyon" },
] as const;

/**
 * Modulify mimari şablonundan uyarlanmış, kaydırmaya duyarlı üst gezinme çubuğu.
 * Üstte şeffaf durur; kaydırıldığında sıcak kâğıt buzlu cam ve ince pafta çizgisi kazanır.
 */
export function HomeNavbar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.homeSurface = "paper";

    const updateScroll = () => {
      setScrolled(window.scrollY > 14);
    };
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateScroll);
      delete document.documentElement.dataset.homeSurface;
    };
  }, []);

  return (
    <header
      data-site-header
      className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color,backdrop-filter] duration-300 ${
        scrolled
          ? "border-[var(--arch-rule)]/85 bg-[var(--arch-paper)]/90 backdrop-blur-md"
          : "border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-3 px-5 md:h-[72px] md:px-8">
        {/* Sol Marka: Geometrik Mimari Kemer Amblemi */}
        <div data-home-navbar-logo className="shrink-0">
          <Link
            href="/"
            prefetch={false}
            className="group inline-flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--arch-blueprint)]"
          >
            <svg
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="h-8 w-8 shrink-0 text-[var(--arch-ink)] transition-colors duration-300 group-hover:text-[var(--arch-blueprint)]"
            >
              <rect x="2.5" y="2.5" width="27" height="27" stroke="currentColor" strokeWidth="1.4" />
              <path d="M8.5 29.5V16.5C8.5 12.36 11.86 9 16 9C20.14 9 23.5 12.36 23.5 16.5V29.5" stroke="currentColor" strokeWidth="1.4" />
              <line x1="2.5" y1="9" x2="29.5" y2="9" stroke="currentColor" strokeWidth="0.9" />
              <line x1="16" y1="2.5" x2="16" y2="9" stroke="currentColor" strokeWidth="0.9" />
            </svg>
            <span className="flex flex-col leading-none">
              <span className="arch-font-heading text-[17px] font-medium tracking-[-0.015em] text-[var(--arch-ink)]">
                İnşa Blog
              </span>
              <span className="mt-1 font-mono text-[9.5px] uppercase tracking-[0.2em] text-[var(--arch-ink-muted)]">
                MÜHENDİS &amp; MİMAR
              </span>
            </span>
          </Link>
        </div>

        {/* Orta Navigasyon: Portal Modülleri */}
        <nav
          aria-label="Ana navigasyon"
          className="hidden items-center gap-0.5 xl:flex"
        >
          {DESKTOP_NAV_LINKS.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              prefetch={false}
              data-testid="home-desktop-nav-item"
              className="rounded-full px-3 py-2 text-[14px] font-normal text-[var(--arch-ink)]/80 transition-colors duration-200 hover:text-[var(--arch-blueprint)] focus-visible:outline-2 focus-visible:outline-[var(--arch-blueprint)] whitespace-nowrap 2xl:px-3.5"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Sağ Aksiyonlar: Hızlı Ara + Birincil CTA + Çıkış + Mobil Çekmece */}
        <div className="flex shrink-0 items-center gap-2">
          <HomeSearchButton
            ariaLabel="Hızlı Ara"
            className="inline-flex h-10 items-center gap-2 rounded-md border border-[var(--arch-rule)] bg-[var(--arch-surface)]/75 px-3 text-[13px] font-medium text-[var(--arch-ink)]/85 transition-all duration-200 hover:border-[var(--arch-blueprint)]/45 hover:bg-[var(--arch-surface)] hover:text-[var(--arch-blueprint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--arch-blueprint)] whitespace-nowrap cursor-pointer"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Ara</span>
            <kbd className="hidden rounded border border-[var(--arch-rule)] bg-[var(--arch-paper)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--arch-ink-muted)] md:inline">
              Ctrl K
            </kbd>
          </HomeSearchButton>

          <Link
            href="/dokumantasyon"
            prefetch={false}
            className="group hidden h-10 items-center gap-1.5 rounded-md bg-[var(--arch-ink)] pl-4 pr-3 text-[13.5px] font-medium text-white transition-colors duration-200 hover:bg-[var(--arch-blueprint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--arch-blueprint)] md:inline-flex whitespace-nowrap"
          >
            <span>Çalışma Alanı</span>
            <ArrowUpRight
              className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>

          <SiteLogoutButton variant="home" className="hidden sm:inline-flex" />

          <HomeMobileNavDrawer />
        </div>
      </div>
    </header>
  );
}
