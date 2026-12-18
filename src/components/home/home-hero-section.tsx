import { Search } from "lucide-react";
import { HomeHeroVisual } from "@/components/home/home-hero-visual";
import { HomeHologramDock } from "@/components/home/home-hologram-dock";
import { HomeSearchButton } from "@/components/home/home-search-button";

/**
 * Anasayfa hero kabuğu (Sunucu Bileşeni).
 * Arka plan katmanları, arama çubuğu ve başlık sunucuda render edilir;
 * hologram görseli ve kontrol çubuğu bağımsız küçük istemci adacıklarıdır.
 */
export function HomeHeroSection() {
  return (
    <section
      id="hero"
      data-testid="home-hero"
      data-stage-light="on"
      aria-label="Mühendislik hologram tanıtım alanı"
      className="relative isolate flex min-h-0 w-full flex-1 flex-col overflow-hidden border-b border-[var(--hp-border-subtle)] bg-[var(--hp-bg-page)] transition-colors duration-500"
    >
      <h1 className="sr-only">İnşa Blog — Mühendislik ve Mimarlık Çalışma Alanı</h1>

      {/* Temel tema derinlik gradyanı */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{ background: "var(--hp-hero-radial)" }}
      />

      {/* Açılıp kapatılabilir müze sahne ışığı ve mimari pavyon arka planı */}
      <div
        aria-hidden="true"
        className="hp-hero-stage-layers pointer-events-none absolute inset-0 transition-opacity duration-500"
      >
        <div className="hp-architectural-grid-hero absolute inset-0 opacity-90" />

        {/* Büstün üzerine inen müze spot ışığı konisi */}
        <div className="absolute inset-0" style={{ background: "var(--hp-hero-stage-beam)" }} />

        {/* Omuz ve gövde arkasında heykelsi ışık halesi */}
        <div className="absolute inset-0" style={{ background: "var(--hp-hero-stage-rim)" }} />

        {/* Alt kaide yansıması */}
        <div className="absolute inset-0" style={{ background: "var(--hp-hero-stage-floor)" }} />

        {/* Eşmerkezli mimari pavyon halkaları (mobilde orantılı ölçek) */}
        <div
          className="absolute left-1/2 top-[58%] h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full border sm:top-[56%] sm:h-[680px] sm:w-[680px]"
          style={{ borderColor: "var(--hp-hero-stage-ring)" }}
        />
        <div
          className="absolute left-1/2 top-[56%] hidden h-[940px] w-[940px] -translate-x-1/2 -translate-y-1/2 rounded-full border sm:block"
          style={{ borderColor: "var(--hp-hero-stage-ring)", opacity: 0.55 }}
        />

        {/* Müze köşe vinyeti */}
        <div className="absolute inset-0" style={{ background: "var(--hp-hero-vignette)" }} />
      </div>

      {/* Temiz galeri sahnesi: üstte komut arama çubuğu, tam sahnede WebGL hologram */}
      <div className="relative z-20 mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 pt-4 sm:px-6 sm:pt-5 lg:px-12 lg:pt-7 lg:pb-0 lg:pointer-events-none">
        {/* Filozofun tepesinde hizalı mimari arama çubuğu */}
        <div className="relative z-30 mx-auto w-full max-w-[468px] lg:pointer-events-auto">
          <HomeSearchButton
            ariaLabel="KAKS, maliyet, donatı veya TBDY 2018 ara"
            className="group relative flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded-xl border border-[var(--hp-border-strong)] bg-[var(--hp-bg-dock)] px-3 py-2 text-left transition-all duration-200 hover:-translate-y-[1px] hover:border-[var(--hp-accent-border)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--hp-accent)] cursor-pointer shadow-[0_14px_38px_-14px_rgba(0,0,0,0.52),inset_0_1px_0_rgba(255,244,230,0.14)] sm:gap-3"
          >
            <span className="inline-flex min-w-0 items-center gap-2.5 sm:gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--hp-accent-border)]/45 bg-[var(--hp-accent-soft)] text-[var(--hp-accent)] transition-colors group-hover:border-[var(--hp-accent-border)] group-hover:bg-[var(--hp-accent)] group-hover:text-[var(--hp-accent-ink)]">
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="truncate text-[12px] font-medium tracking-[-0.01em] text-[var(--hp-ink-secondary)] transition-colors group-hover:text-[var(--hp-ink-primary)] sm:text-[13px]">
                <span className="sm:hidden">KAKS, maliyet, donatı ara...</span>
                <span className="hidden sm:inline">KAKS, maliyet, donatı veya TBDY 2018 ara...</span>
              </span>
            </span>

            <span className="hidden shrink-0 items-center gap-1 pr-0.5 sm:inline-flex">
              <kbd className="rounded border border-[var(--hp-border-subtle)] bg-[var(--hp-bg-dock-inner)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--hp-ink-muted)] transition-colors group-hover:border-[var(--hp-accent-border)]/50 group-hover:text-[var(--hp-ink-primary)]">
                Ctrl
              </kbd>
              <kbd className="rounded border border-[var(--hp-border-subtle)] bg-[var(--hp-bg-dock-inner)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--hp-ink-muted)] transition-colors group-hover:border-[var(--hp-accent-border)]/50 group-hover:text-[var(--hp-ink-primary)]">
                K
              </kbd>
            </span>
          </HomeSearchButton>
        </div>

        <HomeHeroVisual />
      </div>

      <HomeHologramDock />
    </section>
  );
}
