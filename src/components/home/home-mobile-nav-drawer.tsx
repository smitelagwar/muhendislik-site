"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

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

/** Anasayfa üst çubuğu için mobil çekmece düğmesi ve odak kilitli açılır menü adacığı. */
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
        className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[var(--hp-border-subtle)] bg-[var(--hp-bg-surface)] text-[var(--hp-ink-primary)] transition-colors hover:border-[var(--hp-accent-border)] xl:hidden cursor-pointer"
      >
        {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {mobileOpen && (
        <nav
          id="mobile-navigation-drawer"
          ref={drawerRef}
          aria-label="Mobil navigasyon"
          className="absolute inset-x-0 top-full z-40 max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-b border-t border-[var(--hp-border-subtle)] bg-[var(--hp-bg-surface)] px-4 py-3 shadow-xl xl:hidden"
        >
          <div className="flex flex-col gap-1">
            {MOBILE_DRAWER_LINKS.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                data-testid="mobile-menu-item"
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] items-center rounded-md px-3 py-2 text-sm font-medium text-[var(--hp-ink-primary)] transition-colors hover:bg-[var(--hp-bg-surface-hover)] hover:text-[var(--hp-accent)]"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </>
  );
}
