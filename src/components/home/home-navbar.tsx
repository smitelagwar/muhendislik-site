import Link from "next/link";
import { Search } from "lucide-react";
import { HomeMobileNavDrawer } from "@/components/home/home-mobile-nav-drawer";
import { HomeSearchButton } from "@/components/home/home-search-button";

const DESKTOP_NAV_LINKS = [
  { id: "hesaplamalar", label: "Hesaplamalar", href: "/hesaplamalar", prefetch: true },
  { id: "araclar", label: "Araçlar", href: "/kategori/araclar", prefetch: true },
  { id: "mevzuat", label: "Mevzuat", href: "/kategori/deprem-yonetmelik", prefetch: true },
  { id: "belgeler", label: "Belgeler", href: "/belgeler", prefetch: true },
  { id: "3d-kutuphane", label: "3D Kütüphane", href: "/3d-kutuphane", prefetch: false },
  { id: "sanal-tur", label: "Sanal Tur", href: "/sanal-tur", prefetch: false },
  { id: "ingilizce", label: "İngilizce", href: "/ingilizce", prefetch: false },
  { id: "dokumantasyon", label: "Dokümantasyon", href: "/dokumantasyon", prefetch: false },
] as const;

/** Anasayfa üst gezinme çubuğu (Sunucu Bileşeni; arama ve mobil çekmece istemci adacığıdır). */
export function HomeNavbar() {
  return (
    <header
      data-site-header
      data-home-atmosphere="crimson"
      className="sticky top-0 z-40 border-b border-[var(--hp-border-subtle)] bg-[var(--hp-bg-nav)] lg:backdrop-blur-md transition-colors duration-500"
    >
      <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-3 px-4 py-3 sm:gap-6 sm:px-6 sm:py-4 lg:px-10">
        {/* Bölge 1: Tek metin marka logosu */}
        <div data-home-navbar-logo className="shrink-0">
          <Link
            href="/"
            prefetch={false}
            className="hp-font-display inline-flex items-center text-lg font-bold tracking-tight text-[var(--hp-ink-primary)] transition-colors hover:text-[var(--hp-accent)] whitespace-nowrap"
          >
            İnşa Blog
          </Link>
        </div>

        {/* Bölge 2: Masaüstü ana portal bağlantıları */}
        <nav aria-label="Ana navigasyon" className="hidden items-center gap-3 xl:flex 2xl:gap-6">
          {DESKTOP_NAV_LINKS.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              prefetch={item.prefetch ? undefined : false}
              data-testid="home-desktop-nav-item"
              className="text-sm font-medium text-[var(--hp-ink-secondary)] transition-colors hover:text-[var(--hp-ink-primary)] whitespace-nowrap shrink-0"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Bölge 3: Hızlı Ara + Mobil Menü */}
        <div className="flex items-center gap-2 shrink-0 sm:gap-2.5">
          <HomeSearchButton
            ariaLabel="Hızlı Ara"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[var(--hp-border-strong)] bg-[var(--hp-bg-surface)]/80 px-3 py-2 text-xs font-medium text-[var(--hp-ink-primary)] transition-colors hover:border-[var(--hp-accent-border)] hover:bg-[var(--hp-accent-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--hp-accent)] whitespace-nowrap shrink-0 cursor-pointer sm:gap-2.5 sm:px-3.5"
          >
            <Search className="h-3.5 w-3.5 text-[var(--hp-accent)]" aria-hidden="true" />
            <span>Hızlı Ara</span>
            <kbd className="hidden font-mono text-[11px] text-[var(--hp-ink-muted)] sm:inline">
              Ctrl K
            </kbd>
          </HomeSearchButton>

          <HomeMobileNavDrawer />
        </div>
      </div>
    </header>
  );
}
