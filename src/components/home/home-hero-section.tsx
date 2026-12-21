import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { ArchitecturalBlueprintCanvas } from "@/components/home/architectural-blueprint-canvas";

/**
 * Anasayfa giriş bölümü (Modulify mimari estetiği + etkileşimli mavi kopya merceği).
 * Masaüstünde (xl+) başlık bloğu çizimin sağ-üst beyaz gökyüzü boşluğuna yerleşir;
 * mobil ve tablette dikey, taşmasız ve ferah bir akış sunar.
 */
export function HomeHeroSection() {
  return (
    <section
      id="hero"
      data-testid="home-hero"
      aria-labelledby="hero-title"
      className="arch-bg-dots relative isolate overflow-hidden bg-[var(--arch-paper)]"
    >
      {/* Metin ve CTA Bloğu: xl ekranlarda çizimin sağ-üst açık gökyüzü alanına yerleşir */}
      <div className="relative z-20 px-5 pt-28 text-center md:pt-36 xl:pointer-events-none xl:absolute xl:inset-x-0 xl:top-0 xl:pl-[38%] xl:pr-[3%] xl:pt-[clamp(7.2rem,9.2vw,9.8rem)]">
        <div className="mx-auto max-w-[700px] xl:pointer-events-auto">
          <h1
            id="hero-title"
            className="arch-font-heading arch-enter-1 text-[clamp(2.75rem,8.8vw,4.65rem)] font-normal leading-[0.96] tracking-[-0.035em] text-[var(--arch-ink)] xl:text-[clamp(4.15rem,5.4vw,5.65rem)]"
          >
            <span className="text-[var(--arch-headline-muted)]">Kalıcı yapılar</span>{" "}
            <br className="hidden sm:inline" />
            için mühendislik.
          </h1>

          <p className="arch-enter-2 mx-auto mt-6 max-w-[510px] text-[17px] leading-relaxed text-[var(--arch-ink-secondary)] md:text-[18px]">
            Betonarme hesaplamaları, TBDY 2018 mevzuatı, 3B sanal turlar ve
            teknik dokümantasyon — hepsi tek çalışma masasında.
          </p>

          <div className="arch-enter-3 mt-9 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
            <Link
              href="/hesaplamalar"
              prefetch={false}
              className="group inline-flex h-11 items-center gap-2 rounded-md bg-[var(--arch-ink)] px-6 text-[15px] font-medium text-white shadow-[0_12px_30px_-12px_rgba(18,18,18,0.58)] transition-all duration-200 hover:-translate-y-[1px] hover:bg-[var(--arch-blueprint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--arch-blueprint)]"
            >
              <span>Hesaplamalara başla</span>
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>

            <Link
              href="#portal-alanlari"
              prefetch={false}
              className="group inline-flex h-11 items-center gap-1.5 text-[15px] font-medium text-[var(--arch-ink)]/80 underline-offset-4 transition-colors duration-200 hover:text-[var(--arch-blueprint)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--arch-blueprint)]"
            >
              <span>Modülleri keşfet</span>
              <ArrowDown
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-y-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>

          <p className="arch-enter-4 mt-8 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--arch-ink-muted)]">
            ( MAVİ KOPYAYI GÖRMEK İÇİN ÇİZİM ÜZERİNDE GEZİN )
          </p>
        </div>
      </div>

      {/* Mimari Çizim ve Etkileşimli Mavi Kopya Merceği (z-index olmadan section nokta ızgarasıyla kaynaşır) */}
      <div className="relative mt-8 md:mt-10 xl:mt-0">
        <ArchitecturalBlueprintCanvas />
      </div>
    </section>
  );
}
