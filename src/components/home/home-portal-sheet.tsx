"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Box,
  Calculator,
  Compass,
  FileDown,
  FolderArchive,
  Languages,
  Scale,
  Search,
  Wrench,
} from "lucide-react";
import { HomeSearchButton } from "@/components/home/home-search-button";
import { SiteLogoutButton } from "@/components/site-auth/site-logout-button";

const PORTAL_MODULES = [
  {
    code: "01",
    category: "Hesaplamalar",
    title: "Maliyet, metraj ve ruhsat ön fizibilite",
    description:
      "2026 resmi birim maliyetleri, hızlı metraj, yapı denetim ve laboratuvar ücret hesapları.",
    href: "/hesaplamalar",
    icon: Calculator,
  },
  {
    code: "02",
    category: "Yapısal Araçlar",
    title: "TS 500 kesit araçları, Hsyncad ve simülasyonlar",
    description:
      "Kolon, kiriş, döşeme, zımbalama, 3B donatı detay simülasyonları ve statik çalışma ortamı.",
    href: "/kategori/araclar",
    icon: Wrench,
  },
  {
    code: "03",
    category: "Mevzuat & TBDY",
    title: "TBDY 2018 arşivi ve deprem analizleri",
    description:
      "Bölüm bazlı yönetmelik okuyucu, tam metin arama, düzensizlik ve tasarım spektrumu rehberleri.",
    href: "/kategori/deprem-yonetmelik",
    icon: Scale,
  },
  {
    code: "04",
    category: "Dokümantasyon",
    title: "Proje arşivi, CAD/PDF stüdyo ve süreli paylaşım",
    description:
      "DWG/DXF çizim önizleme, PDF inceleme ve sınırlı erişimli şifreli paylaşım bağlantıları.",
    href: "/dokumantasyon",
    icon: FolderArchive,
  },
  {
    code: "05",
    category: "Sanal Tur",
    title: "3B yürüyüş modelleri ve canlı görüşme odaları",
    description:
      "Ölçülü yapı içi yürüyüş, elektrik/taşıyıcı katmanları ve davetiyeli canlı oturumlar.",
    href: "/sanal-tur",
    icon: Compass,
  },
  {
    code: "06",
    category: "Belgeler",
    title: "Şantiye şefi sözleşmeleri ve PDF stüdyosu",
    description:
      "Beton döküm tutanağı, ruhsat dilekçesi ve İMO sözleşmeleri için anlık PDF üretimi.",
    href: "/belgeler",
    icon: FileDown,
  },
  {
    code: "07",
    category: "3D Kütüphane",
    title: "Yapısal eleman ve mimari model arşivi",
    description:
      "Etkileşimli 3B bileşen galerisi ve doğrudan sahne inceleme ortamı.",
    href: "/3d-kutuphane",
    icon: Box,
  },
  {
    code: "08",
    category: "İngilizce Stüdyosu",
    title: "Kişisel İngilizce gramer ve pratik alanı",
    description:
      "Kişiselleştirilmiş çalışma kartları, dinleme ve etkileşimli alıştırmalar.",
    href: "/ingilizce",
    icon: Languages,
  },
] as const;

/**
 * Hero çiziminin sağ-altına hafifçe binen beyaz mimari çalışma paftası.
 * Referans sitedeki çapraz konstrüksiyon çizgileri ve kademeli kaydırma açılışını taşır.
 */
export function HomePortalSheet() {
  const sheetRef = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = sheetRef.current;
    if (!node) return;

    // prefers-reduced-motion: reduce kuralı home.css içinde öğeleri anında görünür kılar
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="portal-alanlari"
      ref={sheetRef}
      aria-labelledby="portal-sheet-title"
      className="relative z-20 -mt-6 px-4 pb-16 sm:px-6 md:-mt-[7vw] md:pl-[12%] md:pr-6 lg:pl-[15%] lg:pr-10"
    >
      <div className="relative overflow-hidden border border-[var(--arch-rule)] bg-[var(--arch-surface)] shadow-[0_1px_0_rgba(0,0,0,0.02),0_30px_60px_-40px_rgba(18,18,18,0.24)]">
        {/* Tam genişlik mimari çapraz konstrüksiyon çizgileri */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 720"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full text-[var(--arch-rule)]/70"
        >
          <line
            x1="0"
            y1="0"
            x2="1200"
            y2="720"
            stroke="currentColor"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1="1200"
            y1="0"
            x2="640"
            y2="720"
            stroke="currentColor"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {/* Üst Editoryal Başlık Bandı */}
        <div className="relative z-10 grid border-b border-[var(--arch-rule)] lg:grid-cols-[1.1fr_0.9fr]">
          <div
            className="arch-reveal p-7 sm:p-10 lg:border-r lg:border-[var(--arch-rule)] lg:p-14"
            data-reveal={visible ? "shown" : "hidden"}
          >
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--arch-ink-muted)]">
              ( ÇALIŞMA ALANLARI )
            </p>
            <h2
              id="portal-sheet-title"
              className="arch-font-heading mt-4 text-[clamp(2rem,4vw,3.25rem)] font-normal leading-[1.04] tracking-[-0.03em] text-[var(--arch-ink)]"
            >
              Projeden şantiyeye <br />
              tek teknik düzen.
            </h2>
          </div>

          <div
            className="arch-reveal flex flex-col justify-between gap-6 border-t border-[var(--arch-rule)] p-7 sm:p-10 lg:border-t-0 lg:p-14"
            data-reveal={visible ? "shown" : "hidden"}
            style={{ "--rd": "90ms" } as React.CSSProperties}
          >
            <p className="max-w-md text-[16px] leading-relaxed text-[var(--arch-ink-secondary)]">
              Statik hesap araçlarından resmi sözleşme stüdyosuna, CAD/PDF
              arşivinden 3B sanal turlara kadar günlük mühendislik iş akışının
              tamamına doğrudan buradan geçebilirsin.
            </p>

            <div>
              <HomeSearchButton
                ariaLabel="KAKS, maliyet, donatı veya TBDY 2018 ara"
                className="group inline-flex h-11 w-full max-w-sm items-center justify-between gap-3 rounded-md border border-[var(--arch-rule)] bg-[var(--arch-surface-soft)] px-4 text-left text-[13.5px] text-[var(--arch-ink-muted)] transition-all duration-200 hover:border-[var(--arch-blueprint)]/60 hover:bg-[var(--arch-surface)] hover:text-[var(--arch-ink)] cursor-pointer"
              >
                <span className="inline-flex min-w-0 items-center gap-2.5">
                  <Search className="h-4 w-4 shrink-0 text-[var(--arch-blueprint)]" aria-hidden="true" />
                  <span className="truncate">KAKS, maliyet, donatı veya TBDY ara…</span>
                </span>
                <kbd className="hidden shrink-0 rounded border border-[var(--arch-rule)] bg-[var(--arch-paper)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--arch-ink-muted)] sm:inline">
                  Ctrl K
                </kbd>
              </HomeSearchButton>
            </div>
          </div>
        </div>

        {/* Numaralı Modül Izgarası (01–08) */}
        <div className="relative z-10 grid sm:grid-cols-2 xl:grid-cols-4">
          {PORTAL_MODULES.map((mod, index) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.code}
                href={mod.href}
                prefetch={false}
                data-reveal={visible ? "shown" : "hidden"}
                style={{ "--rd": `${120 + index * 45}ms` } as React.CSSProperties}
                className="arch-reveal group relative flex flex-col justify-between border-b border-[var(--arch-rule)] bg-[var(--arch-surface)]/92 p-7 transition-colors duration-200 hover:bg-[var(--arch-blueprint-soft)]/45 sm:odd:border-r xl:border-r xl:[&:nth-child(4n)]:border-r-0 xl:[&:nth-last-child(-n+4)]:border-b-0 sm:p-8"
              >
                {/* Üst mavi kopya vurgu çizgisi (hover ile açılır) */}
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-[var(--arch-blueprint)] transition-transform duration-300 ease-out group-hover:scale-x-100"
                />

                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--arch-ink-muted)] transition-colors group-hover:text-[var(--arch-blueprint)]">
                      {mod.code} / {mod.category}
                    </span>
                    <Icon
                      className="h-4 w-4 text-[var(--arch-ink-muted)] transition-colors duration-200 group-hover:text-[var(--arch-blueprint)]"
                      aria-hidden="true"
                    />
                  </div>

                  <h3 className="arch-font-heading mt-6 text-[19px] font-medium leading-[1.22] tracking-[-0.02em] text-[var(--arch-ink)] transition-colors group-hover:text-[var(--arch-blueprint)]">
                    {mod.title}
                  </h3>

                  <p className="mt-3 text-[14px] leading-relaxed text-[var(--arch-ink-muted)]">
                    {mod.description}
                  </p>
                </div>

                <div className="mt-7 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--arch-ink)]/75 transition-colors group-hover:text-[var(--arch-blueprint)]">
                  <span>Aç</span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            );
          })}
        </div>

        {/* Alt Minimal Pafta Şeridi */}
        <footer className="relative z-10 flex flex-col items-start justify-between gap-4 border-t border-[var(--arch-rule)] bg-[var(--arch-surface-soft)] px-7 py-5 text-[12px] text-[var(--arch-ink-muted)] sm:flex-row sm:items-center sm:px-10">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-[0.14em]">
            <span className="text-[var(--arch-ink)]">İNŞA BLOG</span>
            <span>·</span>
            <span>MÜHENDİS &amp; MİMAR PORTALI</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link
              href="/hakkimizda"
              prefetch={false}
              className="transition-colors hover:text-[var(--arch-blueprint)]"
            >
              Hakkımızda
            </Link>
            <Link
              href="/iletisim"
              prefetch={false}
              className="transition-colors hover:text-[var(--arch-blueprint)]"
            >
              İletişim
            </Link>
            <Link
              href="/gizlilik"
              prefetch={false}
              className="transition-colors hover:text-[var(--arch-blueprint)]"
            >
              Gizlilik
            </Link>
            <SiteLogoutButton variant="home" className="inline-flex h-8 px-2.5 text-[11px]" />
          </div>
        </footer>
      </div>
    </section>
  );
}
