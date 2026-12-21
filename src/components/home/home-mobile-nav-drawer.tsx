"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { SiteLogoutButton } from "@/components/site-auth/site-logout-button";

const MOBILE_DRAWER_LINKS = [
  { id: "home", label: "Ana Sayfa", href: "/" },
  { id: "deprem-yonetmelik", label: "Mevzuat", href: "/kategori/deprem-yonetmelik" },
  { id: "hesaplamalar", label: "Hesaplamalar", href: "/hesaplamalar" },
  { id: "araclar", label: "Araçlar", href: "/kategori/araclar" },
  { id: "belgeler", label: "Belgeler", href: "/belgeler" },
  { id: "3d-kutuphane", label: "3D Kütüphane", href: "/3d-kutuphane" },
  { id: "sanal-tur", label: "Sanal Tur", href: "/sanal-tur" },
  { id: "ingilizce", label: "İngilizce", href: "/ingilizce" },
  { id: "dokumantasyon", label: "Dokümantasyon", href: "/dokumantasyon" },
  { id: "iletisim", label: "İletişim", href: "/iletisim" },
] as const;

/** Anasayfa üst çubuğu için mobil çekmece düğmesi ve odak kilitli açılır menü. */
export function HomeMobileNavDrawer() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const drawerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!mobileOpen) return;

    const previousInlineOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const menuButton = menuButtonRef.current;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);

    const firstFocusable = drawerRef.current?.querySelector<HTMLElement>(
      "a[href], button:not([disabled])",
    );
    firstFocusable?.focus({ preventScroll: true });

    return () => {
      document.body.style.overflow = previousInlineOverflow;
      document.removeEventListener("keydown", onKeyDown);
      menuButton?.focus({ preventScroll: true });
    };
  }, [mobileOpen]);

  return (
    <>
      <button
        type="button"
        ref={menuButtonRef}
        onClick={() => setMobileOpen((prev) => !prev)}
        aria-label={mobileOpen ? "Menüyü kapat" : "Menüyü aç"}
        aria-expanded={mobileOpen}
        aria-controls="mobile-navigation-drawer"
        className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[var(--arch-rule)] bg-[var(--arch-surface)]/85 text-[var(--arch-ink)] transition-colors hover:border-[var(--arch-blueprint)] hover:text-[var(--arch-blueprint)] xl:hidden cursor-pointer"
      >
        {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {mobileOpen && (
        <nav
          id="mobile-navigation-drawer"
          ref={drawerRef}
          aria-label="Mobil navigasyon"
          className="absolute inset-x-0 top-full z-40 max-h-[calc(100dvh-4.25rem)] overflow-y-auto border-b border-t border-[var(--arch-rule)] bg-[var(--arch-paper)]/98 px-5 py-4 shadow-[0_24px_50px_-20px_rgba(18,18,18,0.22)] backdrop-blur-md xl:hidden"
        >
          <div className="flex flex-col gap-1">
            {MOBILE_DRAWER_LINKS.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                data-testid="mobile-menu-item"
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] items-center rounded-md px-3 py-2 text-[15px] font-medium text-[var(--arch-ink)] transition-colors hover:bg-[var(--arch-surface)] hover:text-[var(--arch-blueprint)]"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="mt-3 border-t border-[var(--arch-rule)] pt-3">
            <SiteLogoutButton
              variant="menu"
              className="border-[var(--arch-rule)] bg-[var(--arch-surface)] text-[var(--arch-ink)]"
            />
          </div>
        </nav>
      )}
    </>
  );
}
