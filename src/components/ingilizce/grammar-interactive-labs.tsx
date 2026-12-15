"use client";

import { memo, useEffect, useState } from "react";
import { m } from "motion/react";
import {
  ArrowUpRight,
  Clock,
  Mic,
  ScanSearch,
  ShieldAlert,
  Sliders,
} from "lucide-react";
import {
  countInteractiveLabsProgress,
  loadInteractiveLabsProgress,
  subscribeInteractiveLabsProgress,
  type InteractiveLabsProgressSnapshot,
} from "@/lib/ingilizce/grammar-interactive-storage";
import { MUTATOR_CORE_SENTENCES } from "@/lib/ingilizce/grammar-sentence-mutator";
import { XRAY_SENTENCES } from "@/lib/ingilizce/grammar-sentence-xray";
import { TENSE_SCENARIOS } from "@/lib/ingilizce/grammar-tense-timeline";
import {
  TURKLISH_CASES,
  TURKLISH_SCANNER_RULE_COUNT,
} from "@/lib/ingilizce/grammar-turklish-hunter";
import { VOICE_REFLEX_DRILLS } from "@/lib/ingilizce/grammar-voice-reflex";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import { EASE_OUT_EXPO, SPRING_BUTTON } from "@/lib/ingilizce/motion-presets";
import type { EnglishSettings } from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { LabSentenceMutator } from "./lab-sentence-mutator";
import { LabSentenceXray } from "./lab-sentence-xray";
import { LabTenseTimeline } from "./lab-tense-timeline";
import { LabTurklishHunter } from "./lab-turklish-hunter";
import { LabCardMicroVisual } from "./lab-ui-primitives";
import { LabVoiceReflex } from "./lab-voice-reflex";

export type InteractiveLabId =
  | "voice-reflex"
  | "tense-timeline"
  | "sentence-mutator"
  | "sentence-xray"
  | "turklish-hunter";

interface InteractiveLabMeta {
  id: InteractiveLabId;
  index: string;
  eyebrowTr: string;
  titleTr: string;
  subtitleTr: string;
  statsText: string;
  icon: typeof Mic;
  gridSpanClass: string;
}

const INTERACTIVE_LAB_CARDS: InteractiveLabMeta[] = [
  {
    id: "voice-reflex",
    index: "01",
    eyebrowTr: "Sözlü Refleks",
    titleTr: "Sesli Gramer Refleksi",
    subtitleTr:
      "Cümleyi zihninde dönüştür ve yüksek sesle söyle. Çevrimdışı Whisper hem gramer kalıbını hem telaffuzunu anında ölçer.",
    statsText: `${VOICE_REFLEX_DRILLS.length} sözlü görev · A1–C2`,
    icon: Mic,
    gridSpanClass: "lg:col-span-2",
  },
  {
    id: "tense-timeline",
    index: "02",
    eyebrowTr: "Görsel Zaman",
    titleTr: "12 Zaman Çizelgesi Simülatörü",
    subtitleTr:
      "Geçmiş, Şimdi ve Gelecek eksenini sürükle; 12 İngilizce zamanı geometrisi, Türkçe köprüsü ve ikili karşılaştırmayla kavra.",
    statsText: `12 zaman × ${TENSE_SCENARIOS.length} senaryo · 72 örnek`,
    icon: Clock,
    gridSpanClass: "lg:col-span-2",
  },
  {
    id: "sentence-mutator",
    index: "03",
    eyebrowTr: "Canlı Dönüşüm",
    titleTr: "Canlı Cümle Mutasyon Makinesi",
    subtitleTr:
      "Tek cümlede Zaman, Edilgen Çatı, Olumsuz/Soru, Koşul ve Üslup anahtarlarını çevir; değişen kelimeleri anında izle.",
    statsText: `${MUTATOR_CORE_SENTENCES.length} çekirdek cümle · 8 anahtar`,
    icon: Sliders,
    gridSpanClass: "lg:col-span-2",
  },
  {
    id: "sentence-xray",
    index: "04",
    eyebrowTr: "B2–C2 Analiz",
    titleTr: "Cümle Röntgeni",
    subtitleTr:
      "Uzun akademik ve editoryal cümleleri 3 katmanda soyarak saf çekirdeğine indir; her yan cümleciğin görevini incele ve Çekirdek Avı oyna.",
    statsText: `${XRAY_SENTENCES.length} ileri cümle · 3 soyma katmanı · Çekirdek Avı`,
    icon: ScanSearch,
    gridSpanClass: "lg:col-span-3",
  },
  {
    id: "turklish-hunter",
    index: "05",
    eyebrowTr: "Hata Dedektörü",
    titleTr: "“Türkçe Beyin” Tuzak Avcısı",
    subtitleTr:
      `Türkçeden İngilizceye sızan klasik tuzakları tek dokunuşla yakala ya da kendi cümleni ${TURKLISH_SCANNER_RULE_COUNT} çevrimdışı kuralla canlı tara.`,
    statsText: `${TURKLISH_CASES.length} Turklish vakası · ${TURKLISH_SCANNER_RULE_COUNT} kurallı tarayıcı`,
    icon: ShieldAlert,
    gridSpanClass: "md:col-span-2 lg:col-span-3",
  },
];

export interface GrammarInteractiveHubProps {
  hapticsEnabled: boolean;
  onOpenLab: (id: InteractiveLabId) => void;
}

export const GrammarInteractiveHub = memo(function GrammarInteractiveHub({
  hapticsEnabled,
  onOpenLab,
}: GrammarInteractiveHubProps) {
  const [labProgress, setLabProgress] =
    useState<InteractiveLabsProgressSnapshot>(() =>
      loadInteractiveLabsProgress()
    );

  useEffect(() => {
    setLabProgress(loadInteractiveLabsProgress());
    return subscribeInteractiveLabsProgress(() => {
      setLabProgress(loadInteractiveLabsProgress());
    });
  }, []);

  const progressCounts = countInteractiveLabsProgress(labProgress);

  const getProgressBadge = (id: InteractiveLabId): string | null => {
    if (id === "voice-reflex" && progressCounts.voiceReflex > 0) {
      return `${progressCounts.voiceReflex}/${VOICE_REFLEX_DRILLS.length} geçildi`;
    }
    if (id === "sentence-xray" && progressCounts.xray > 0) {
      return `${progressCounts.xray}/${XRAY_SENTENCES.length} avlandı`;
    }
    if (id === "turklish-hunter" && progressCounts.turklish > 0) {
      return `${progressCounts.turklish}/${TURKLISH_CASES.length} temizlendi`;
    }
    return null;
  };

  return (
    <div
      data-testid="grammar-interactive-hub"
      className="mx-auto w-full max-w-[560px] space-y-6 lg:max-w-[1040px]"
    >
      {/* Editorial Intro */}
      <m.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
        className="flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between"
      >
        <div className="space-y-1">
          <h2 className="text-[20px] leading-snug font-semibold tracking-[-0.025em] text-balance text-foreground sm:text-[22px]">
            İnteraktif Gramer Laboratuvarları
          </h2>
          <p className="max-w-2xl text-[13.5px] leading-relaxed text-muted-foreground">
            Kuralı pasif okumak yerine zamanı sürükle, cümleyi canlı dönüştür,
            ileri metinleri röntgenden geçir ve Türkçe beyin tuzaklarını
            çevrimdışı avla.
          </p>
        </div>
        <span className="shrink-0 font-mono text-[11.5px] text-muted-foreground tabular-nums">
          5 laboratuvar · %100 çevrimdışı
        </span>
      </m.div>

      {/* Balanced 3 + 2 Architectural Bento Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-6">
        {INTERACTIVE_LAB_CARDS.map((lab, idx) => {
          const Icon = lab.icon;
          return (
            <m.button
              key={lab.id}
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.24,
                delay: idx * 0.04,
                ease: EASE_OUT_EXPO,
              }}
              whileHover={{ y: -2, transition: { duration: 0.16, ease: EASE_OUT_EXPO } }}
              whileTap={{ scale: 0.985, transition: SPRING_BUTTON }}
              data-testid={`interactive-lab-card-${lab.id}`}
              onClick={() => {
                triggerHaptic("tap", hapticsEnabled);
                onOpenLab(lab.id);
              }}
              className={cn(
                "glass-card group flex flex-col justify-between gap-4 rounded-2xl p-5 text-left transition-colors duration-200 hover:border-teal-600/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring dark:hover:border-teal-400/35",
                lab.gridSpanClass
              )}
            >
              <div className="space-y-4">
                {/* Top Quiet Metadata Row */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-[11.5px] text-muted-foreground tabular-nums">
                    <span className="font-semibold text-teal-700 dark:text-teal-300">
                      {lab.index}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{lab.eyebrowTr}</span>
                  </div>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-foreground/[0.045] text-foreground/75 transition-colors duration-200 group-hover:bg-teal-600/12 group-hover:text-teal-700 dark:bg-foreground/[0.07] dark:group-hover:bg-teal-400/15 dark:group-hover:text-teal-300">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>

                {/* Bespoke Architectural Signature Micro-Visual */}
                <div className="rounded-xl bg-background/65 px-3 py-2 ring-1 ring-border/55 transition-colors duration-200 group-hover:ring-teal-600/25 dark:group-hover:ring-teal-400/25">
                  <LabCardMicroVisual labId={lab.id} />
                </div>

                {/* Editorial Title & Description */}
                <div className="space-y-1.5">
                  <h3 className="text-[16.5px] leading-snug font-semibold tracking-[-0.018em] text-balance text-foreground">
                    {lab.titleTr}
                  </h3>
                  <p className="text-[13px] leading-[1.58] text-muted-foreground">
                    {lab.subtitleTr}
                  </p>
                </div>
              </div>

              {/* Clean Footer Strip */}
              <div className="flex items-center justify-between gap-2 border-t border-border/65 pt-3">
                <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                  <span>{lab.statsText}</span>
                  {(() => {
                    const progressText = getProgressBadge(lab.id);
                    if (!progressText) return null;
                    return (
                      <span
                        data-testid={`interactive-lab-progress-${lab.id}`}
                        className="font-semibold text-teal-700 dark:text-teal-300"
                      >
                        · {progressText}
                      </span>
                    );
                  })()}
                </div>
                <ArrowUpRight
                  className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-teal-700 dark:group-hover:text-teal-300"
                  aria-hidden="true"
                />
              </div>
            </m.button>
          );
        })}
      </div>
    </div>
  );
});

export interface GrammarInteractiveLabViewProps {
  labId: InteractiveLabId;
  settings: EnglishSettings;
  onBack: () => void;
}

export const GrammarInteractiveLabView = memo(
  function GrammarInteractiveLabView({
    labId,
    settings,
    onBack,
  }: GrammarInteractiveLabViewProps) {
    if (labId === "voice-reflex") {
      return <LabVoiceReflex settings={settings} onBack={onBack} />;
    }
    if (labId === "tense-timeline") {
      return <LabTenseTimeline settings={settings} onBack={onBack} />;
    }
    if (labId === "sentence-mutator") {
      return <LabSentenceMutator settings={settings} onBack={onBack} />;
    }
    if (labId === "sentence-xray") {
      return <LabSentenceXray settings={settings} onBack={onBack} />;
    }
    return <LabTurklishHunter settings={settings} onBack={onBack} />;
  }
);
