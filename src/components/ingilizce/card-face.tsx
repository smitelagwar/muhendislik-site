"use client";

import { memo, useEffect, useMemo, useState } from "react";
import { AnimatePresence, LayoutGroup, m } from "framer-motion";
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  GitBranch,
  Layers,
} from "lucide-react";
import { formatTurkishPrompt } from "@/lib/ingilizce/highlight";
import {
  EASE_OUT_EXPO,
  SPRING_CARD_REVEAL,
  SPRING_TAB,
} from "@/lib/ingilizce/motion-presets";
import {
  buildClozeDrills,
  getPhraseDna,
  isPhraseTrack,
  parseDialogueTurns,
} from "@/lib/ingilizce/phrase-drill";
import { canAnalyzeSentenceBlocks } from "@/lib/ingilizce/sentence-blocks";
import {
  buildSentenceSlides,
  type SentenceSlide,
} from "@/lib/ingilizce/sentence-slides";
import { computeDialogueTurnWordOffsets } from "@/lib/ingilizce/sentence-tracker";
import type {
  CardDirection,
  ExampleKind,
  ExampleLayoutMode,
  LexiconExample,
  LexiconItem,
  ProgressRecord,
  SentenceReadingMode,
} from "@/lib/ingilizce/types";
import {
  getWordNetworkPreviewCount,
  type NetworkJumpReason,
} from "@/lib/ingilizce/word-network";
import { cn } from "@/lib/utils";
import { PhraseClozeDrill } from "./phrase-cloze-drill";
import {
  SentenceCarousel,
  type ActiveExampleTarget,
} from "./sentence-carousel";
import { SentenceXrayPanel } from "./sentence-xray-panel";
import { SpeakButton } from "./speak-button";
import { useSentenceSpeechProgress } from "./use-speech-progress";
import {
  AlignedTurkishSentence,
  InteractiveSentence,
  useWordLookup,
} from "./word-lookup-popover";
import { WordNetworkPanel } from "./word-network-panel";

const EXAMPLE_KIND_META: Record<
  ExampleKind,
  { label: string; labelClass: string }
> = {
  ex: {
    label: "Örnek",
    labelClass: "text-muted-foreground",
  },
  q: {
    label: "Soru",
    labelClass: "text-sky-600 dark:text-sky-400/90",
  },
  warn: {
    label: "Dikkat",
    labelClass: "text-amber-600 dark:text-amber-400",
  },
  sense: {
    label: "Farklı anlam",
    labelClass: "text-emerald-600 dark:text-emerald-400/90",
  },
  dial: {
    label: "Mini diyalog",
    labelClass: "text-violet-600 dark:text-violet-400/90",
  },
};

const ExtraExampleRow = memo(function ExtraExampleRow({
  example,
  index,
  item,
  accent,
  rate,
  readingMode,
  onManualSpeak,
}: {
  example: LexiconExample;
  index: number;
  item: LexiconItem;
  accent: "en-US" | "en-GB";
  rate: 0.75 | 1;
  readingMode: SentenceReadingMode;
  onManualSpeak?: () => void;
}) {
  const meta = EXAMPLE_KIND_META[example.k];
  const heading = example.l ? `${meta.label} · ${example.l}` : meta.label;
  const dialogueTurns =
    example.k === "dial" ? parseDialogueTurns(example.en, example.tr) : null;
  const trackingId = `${item.id}-extra-${index}`;
  const speakableText = dialogueTurns
    ? dialogueTurns.map((t) => t.en).join(" ")
    : example.en;
  const speechProgress = useSentenceSpeechProgress({
    trackingId,
    text: speakableText,
    enabled: readingMode !== "off",
  });
  const dialogueTurnRanges = useMemo(
    () => (dialogueTurns ? computeDialogueTurnWordOffsets(dialogueTurns) : []),
    [dialogueTurns]
  );

  if (example.k === "dial" && dialogueTurns) {
    return (
      <div
        data-testid="study-card-extra-dial"
        className="glass-panel rounded-[20px] px-3.5 py-3 transition-colors"
      >
        <div className="flex items-center justify-between gap-2">
          <p
            className={cn(
              "font-mono text-[11px] font-medium uppercase tracking-wider",
              meta.labelClass
            )}
          >
            <span>{heading}</span>
            {speechProgress.isReading &&
            speechProgress.activeWordIndex !== null &&
            speechProgress.totalWords > 0 ? (
              <span
                className={cn(
                  "ml-1.5 font-semibold tabular-nums",
                  speechProgress.speedMode === "slow"
                    ? "text-sky-600 dark:text-sky-300"
                    : "text-amber-600 dark:text-amber-300"
                )}
              >
                ·{" "}
                {Math.min(
                  speechProgress.totalWords,
                  speechProgress.activeWordIndex + 1
                )}
                /{speechProgress.totalWords}
              </span>
            ) : null}
          </p>
          <SpeakButton
            text={speakableText}
            dialogue={dialogueTurns.map((t) => ({
              speaker: t.speaker,
              text: t.en,
            }))}
            trackingId={trackingId}
            accent={accent}
            rate={rate}
            size="sm"
            testId={`speak-extra-btn-${index}`}
            ariaLabel="Diyalogu dinle"
            title="Diyalogu dinle"
            onBeforeSpeak={onManualSpeak}
            className="shrink-0"
          />
        </div>

        <div className="mt-1.5 space-y-2">
          {dialogueTurns.map((turn, turnIdx) => {
            const range = dialogueTurnRanges[turnIdx];
            const activeIdx = speechProgress.activeWordIndex;
            const isTurnActive = Boolean(
              speechProgress.isReading &&
                range &&
                activeIdx !== null &&
                activeIdx >= range.startWordIndex &&
                activeIdx <= range.endWordIndex
            );
            const isTurnSpoken = Boolean(
              speechProgress.isReading &&
                range &&
                activeIdx !== null &&
                activeIdx > range.endWordIndex
            );
            return (
              <div
                key={turn.speaker}
                className={cn(
                  "flex items-start gap-2 rounded-xl px-2 py-1 -mx-2 transition-[background-color,opacity,box-shadow] duration-150",
                  isTurnActive &&
                    (speechProgress.speedMode === "slow"
                      ? "bg-sky-500/[0.08] ring-1 ring-sky-500/25"
                      : "bg-amber-500/[0.08] ring-1 ring-amber-500/25"),
                  isTurnSpoken && "opacity-60"
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-0.5 w-4 shrink-0 font-mono text-[11px] font-semibold transition-colors",
                    isTurnActive
                      ? speechProgress.speedMode === "slow"
                        ? "text-sky-600 dark:text-sky-300"
                        : "text-amber-600 dark:text-amber-300"
                      : "text-muted-foreground"
                  )}
                >
                  {turn.speaker}:
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] leading-relaxed text-foreground/92">
                    <InteractiveSentence
                      sentence={turn.en}
                      targetWord={item.w}
                      contextItem={item}
                      accent={accent}
                      rate={rate}
                      scopeKey={`${item.id}-dial-${index}-${turn.speaker}`}
                      readingMode={readingMode}
                      activeWordIndex={speechProgress.activeWordIndex}
                      wordIndexOffset={range?.startWordIndex ?? 0}
                      readingSpeedMode={speechProgress.speedMode}
                    />
                  </p>
                  <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground">
                    <AlignedTurkishSentence
                      text={turn.tr}
                      scopeKey={`${item.id}-dial-${index}-${turn.speaker}`}
                      englishSentence={turn.en}
                      targetWord={item.w}
                      contextItem={item}
                      accent={accent}
                      rate={rate}
                      readingMode={readingMode}
                    />
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid={`study-card-extra-${example.k}`}
      className={cn(
        "space-y-1",
        example.k === "warn" &&
          "rounded-xl border border-amber-500/30 bg-amber-500/[0.04] px-3 py-2.5"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1 pt-0.5">
          <p
            className={cn(
              "font-mono text-[11px] font-medium uppercase tracking-wider",
              meta.labelClass
            )}
          >
            <span>{heading}</span>
            {speechProgress.isReading &&
            speechProgress.activeWordIndex !== null &&
            speechProgress.totalWords > 0 ? (
              <span
                className={cn(
                  "ml-1.5 font-semibold tabular-nums",
                  speechProgress.speedMode === "slow"
                    ? "text-sky-600 dark:text-sky-300"
                    : "text-amber-600 dark:text-amber-300"
                )}
              >
                ·{" "}
                {Math.min(
                  speechProgress.totalWords,
                  speechProgress.activeWordIndex + 1
                )}
                /{speechProgress.totalWords}
              </span>
            ) : null}
          </p>

          {example.bad && example.good ? (
            <div
              data-testid="study-card-warn-contrast"
              className="mt-1.5 grid grid-cols-1 gap-1 rounded-lg border border-border/60 bg-background/60 px-2.5 py-2 text-xs sm:grid-cols-2"
            >
              <p className="text-rose-700 dark:text-rose-400">
                <span className="font-mono font-semibold">Yanlış:</span>{" "}
                <span className="line-through opacity-85">{example.bad}</span>
              </p>
              <p className="text-emerald-700 dark:text-emerald-400">
                <span className="font-mono font-semibold">Doğru:</span>{" "}
                <span className="font-medium">{example.good}</span>
              </p>
            </div>
          ) : null}

          <p className="mt-1.5 text-[14px] leading-relaxed text-foreground/90">
            <InteractiveSentence
              sentence={example.en}
              targetWord={item.w}
              contextItem={item}
              accent={accent}
              rate={rate}
              scopeKey={`${item.id}-ex-${index}`}
              readingMode={readingMode}
              activeWordIndex={speechProgress.activeWordIndex}
              readingSpeedMode={speechProgress.speedMode}
            />
          </p>
          <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">
            <AlignedTurkishSentence
              text={example.tr}
              scopeKey={`${item.id}-ex-${index}`}
              englishSentence={example.en}
              targetWord={item.w}
              contextItem={item}
              accent={accent}
              rate={rate}
              readingMode={readingMode}
            />
          </p>
          {example.n ? (
            <p className="mt-1 text-xs leading-relaxed text-amber-700 dark:text-amber-300/85">
              {example.n}
            </p>
          ) : null}
        </div>
        <SpeakButton
          text={example.en}
          trackingId={trackingId}
          accent={accent}
          rate={rate}
          size="sm"
          testId={`speak-extra-btn-${index}`}
          ariaLabel="Cümleyi dinle"
          title="Cümleyi dinle"
          onBeforeSpeak={onManualSpeak}
          className="shrink-0"
        />
      </div>
    </div>
  );
});

export interface CardFaceProps {
  item: LexiconItem;
  revealed: boolean;
  accent: "en-US" | "en-GB";
  rate: 0.75 | 1;
  direction?: CardDirection;
  exampleLayout?: ExampleLayoutMode;
  sentenceReadingMode?: SentenceReadingMode;
  compact?: boolean;
  sameDeckItems?: readonly LexiconItem[];
  progress?: Record<string, ProgressRecord>;
  onOpenNetworkCard?: (item: LexiconItem, via: NetworkJumpReason) => void;
  onHeaderCollapse?: () => void;
  onManualSpeak?: () => void;
  onActiveExampleChange?: (target: ActiveExampleTarget | undefined) => void;
}

export const CardFace = memo(function CardFace({
  item,
  revealed,
  accent,
  rate,
  direction = "en-tr",
  exampleLayout = "carousel",
  sentenceReadingMode = "color-sync",
  compact = false,
  sameDeckItems,
  progress,
  onOpenNetworkCard,
  onHeaderCollapse,
  onManualSpeak,
  onActiveExampleChange,
}: CardFaceProps) {
  const [tipOpen, setTipOpen] = useState(false);
  const [networkOpen, setNetworkOpen] = useState(false);
  const [xrayOpen, setXrayOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"examples" | "drill">("examples");
  const [activeCarouselSlide, setActiveCarouselSlide] = useState<
    SentenceSlide | undefined
  >(undefined);
  const wordLookup = useWordLookup();

  const isPhrase = isPhraseTrack(item.t);
  const isReverse = direction === "tr-en";
  const promptTr = isReverse ? formatTurkishPrompt(item.tr, item.w) : item.tr;
  const hasFullGlossExtra = isReverse && promptTr !== item.tr.trim();

  const frontText = isReverse ? promptTr : item.w;
  const frontSizeClass =
    frontText.length > 48
      ? "text-xl sm:text-2xl"
      : frontText.length > 26
        ? "text-2xl sm:text-3xl"
        : frontText.length > 16
          ? "text-[1.75rem] sm:text-4xl"
          : "text-3xl sm:text-[2.5rem]";

  const answerWordSizeClass =
    item.w.length > 26
      ? "text-xl sm:text-2xl"
      : "text-2xl sm:text-3xl";

  const showSpeakButton = !isReverse || revealed;
  const extraExamples = item.exs && item.exs.length > 0 ? item.exs : null;
  const slides = useMemo(() => buildSentenceSlides(item), [item]);
  const totalSentenceCount = slides.length;

  const phraseDna = useMemo(
    () => (isPhrase && sameDeckItems ? getPhraseDna(item, sameDeckItems) : null),
    [isPhrase, item, sameDeckItems]
  );

  const clozeDrills = useMemo(
    () =>
      isPhrase && sameDeckItems ? buildClozeDrills(item, sameDeckItems) : [],
    [isPhrase, item, sameDeckItems]
  );

  const hasDrillTab = isPhrase && clozeDrills.length > 0;
  const useCarousel =
    !compact && exampleLayout === "carousel" && slides.length > 0;
  const hasSiblings = Boolean(phraseDna && phraseDna.siblings.length > 0);
  const hasTip = Boolean(item.tip);
  const hasTipOrSiblings = hasTip || hasSiblings;

  const tipDisclosureLabel =
    hasTip && hasSiblings
      ? "İpucu ve aile"
      : hasTip
        ? isPhrase
          ? "Kullanım ipucu"
          : "Not"
        : item.t === "PV"
          ? "Aynı fiil ailesinden"
          : "Aynı gruptan";

  const primaryListTrackingId = `${item.id}-primary`;
  const primaryListSpeech = useSentenceSpeechProgress({
    trackingId: primaryListTrackingId,
    text: item.ex ?? "",
    enabled: !useCarousel && Boolean(item.ex) && sentenceReadingMode !== "off",
  });

  const canShowNetwork = Boolean(onOpenNetworkCard && wordLookup?.bundle);

  const networkPreview = useMemo(() => {
    if (!revealed || !canShowNetwork || !wordLookup?.bundle) return null;
    return getWordNetworkPreviewCount(item, wordLookup.bundle);
  }, [canShowNetwork, item, revealed, wordLookup?.bundle]);

  const sameDeckById = useMemo(() => {
    if (!sameDeckItems) return null;
    const map = new Map<string, LexiconItem>();
    for (const it of sameDeckItems) {
      map.set(it.id, it);
    }
    return map;
  }, [sameDeckItems]);

  const activeSlideForXray = activeCarouselSlide ?? slides[0];
  const canShowCarouselXray = useMemo(() => {
    if (!activeSlideForXray) return false;
    if (activeSlideForXray.kind === "dial" && activeSlideForXray.dialogueTurns) {
      return activeSlideForXray.dialogueTurns.some((t) =>
        canAnalyzeSentenceBlocks(t.en, t.tr)
      );
    }
    return canAnalyzeSentenceBlocks(
      activeSlideForXray.en,
      activeSlideForXray.tr
    );
  }, [activeSlideForXray]);

  const canShowInlineXray = useMemo(
    () => canAnalyzeSentenceBlocks(item.ex, item.ext),
    [item.ex, item.ext]
  );

  useEffect(() => {
    setTipOpen(false);
    setNetworkOpen(false);
    setXrayOpen(false);
    setActiveCarouselSlide(slides[0]);
  }, [item.id, slides]);

  // Kart ön yüze kapatıldığında açık katmanları temizle (tekrar açılınca temiz başlasın).
  useEffect(() => {
    if (!revealed) {
      setTipOpen(false);
      setNetworkOpen(false);
      setXrayOpen(false);
    }
  }, [revealed]);

  // Yatay slayt modunda açık katman (Blok röntgeni / Kelime ağı / İpucu) ESC ile kapanır.
  const hasOpenCarouselOverlay =
    useCarousel && revealed && (tipOpen || networkOpen || xrayOpen);
  useEffect(() => {
    if (!hasOpenCarouselOverlay) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // Üstte cümle içi sözlük penceresi açıksa önce o kapansın.
      if (wordLookup?.isLookupOpen()) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      setTipOpen(false);
      setNetworkOpen(false);
      setXrayOpen(false);
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [hasOpenCarouselOverlay, wordLookup]);

  // Dikey liste modunda veya slayt yokken E kısayolunu ana örnekle senkron tut.
  useEffect(() => {
    if (!useCarousel || activeTab !== "examples") {
      onActiveExampleChange?.(
        item.ex
          ? { text: item.ex, trackingId: primaryListTrackingId }
          : undefined
      );
    }
  }, [
    activeTab,
    item.ex,
    onActiveExampleChange,
    primaryListTrackingId,
    useCarousel,
  ]);

  const handleTabSwitch = (nextTab: "examples" | "drill") => {
    wordLookup?.closeLookup();
    setTipOpen(false);
    setNetworkOpen(false);
    setXrayOpen(false);
    setActiveTab(nextTab);
  };

  return (
    <LayoutGroup id={`card-face-${item.id}`}>
      <div
        className={cn(
          "relative flex w-full flex-col overflow-hidden",
          compact
            ? "h-auto px-5 pt-5 pb-4"
            : "h-full px-4 pt-4 pb-3 sm:px-7 sm:pt-6 sm:pb-5"
        )}
      >
        {/* Sağ üst köşede tek ses düğmesi (TR → EN modunda anlam açılmadan görünmez) */}
        {showSpeakButton ? (
          <div className="absolute right-3 top-3 z-20">
            <SpeakButton
              text={item.w}
              accent={accent}
              rate={rate}
              partOfSpeech={item.p}
              onBeforeSpeak={onManualSpeak}
            />
          </div>
        ) : null}

        {/* Ön yüz / Üst kelime başlığı (anlam açıkken yalnızca bu başlığa dokununca ön yüze döner) */}
        <m.div
          layout="position"
          transition={{ layout: SPRING_CARD_REVEAL }}
          className={cn(
            "relative z-10 flex shrink-0 flex-col items-center px-10 text-center",
            revealed ? "pt-0.5 pb-2" : "my-auto py-6"
          )}
        >
          {revealed && onHeaderCollapse && !compact ? (
            <button
              type="button"
              data-testid="card-header-collapse"
              onClick={(event) => {
                event.stopPropagation();
                onHeaderCollapse();
              }}
              aria-label="Ön yüze dön"
              title="Ön yüze dön"
              className="group inline-flex min-h-[44px] max-w-full flex-col items-center justify-center rounded-xl px-3 py-1 transition-[background-color,transform] duration-150 hover:bg-muted/55 active:scale-[0.98] touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <h2
                data-testid="study-card-word"
                className={cn(
                  "max-w-full break-words font-semibold leading-tight tracking-tight text-foreground text-balance",
                  isPhrase ? "text-2xl sm:text-3xl" : frontSizeClass
                )}
              >
                {frontText}
              </h2>
              {item.p ? (
                <p className="mt-0.5 text-xs text-muted-foreground">{item.p}</p>
              ) : null}
            </button>
          ) : (
            <div className="inline-flex max-w-full flex-col items-center justify-center px-3 py-1">
              <h2
                data-testid="study-card-word"
                className={cn(
                  "max-w-full break-words font-semibold leading-tight tracking-tight text-foreground text-balance",
                  revealed && isPhrase ? "text-2xl sm:text-3xl" : frontSizeClass
                )}
              >
                {frontText}
              </h2>
              {item.p ? (
                <p className="mt-1.5 text-sm text-muted-foreground">{item.p}</p>
              ) : isPhrase && !revealed && phraseDna ? (
                <m.p
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                  className="mt-1.5 text-xs text-muted-foreground"
                >
                  {phraseDna.metaParts[0]}
                </m.p>
              ) : null}

              {!revealed && !compact ? (
                <m.p
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, delay: 0.04, ease: EASE_OUT_EXPO }}
                  className="mt-5 text-xs text-muted-foreground/60"
                >
                  Anlamı görmek için dokun
                </m.p>
              ) : null}
            </div>
          )}
        </m.div>

        {/* Arka yüz: popLayout ile kapanırken akıştan anında çıkar, üst başlık merkeze pürüzsüz kayar */}
        <AnimatePresence mode="popLayout" initial={false}>
          {revealed ? (
            <m.div
              key="card-back-panel"
              data-testid="study-card-back"
              data-example-layout={useCarousel ? "carousel" : "list"}
              initial={{ opacity: 0, y: 10, scale: 0.992 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{
                opacity: 0,
                y: 8,
                scale: 0.992,
                transition: { duration: 0.13, ease: "easeOut" },
              }}
              transition={SPRING_CARD_REVEAL}
              style={{ willChange: "transform, opacity" }}
              className={cn(
                "flex w-full flex-col border-t border-border/70 pt-2.5 text-left",
                !compact &&
                  (useCarousel && activeTab === "examples"
                    ? "min-h-0 flex-1 overflow-hidden"
                    : "app-scroll min-h-0 flex-1 overflow-y-auto overscroll-y-contain pr-1")
              )}
            >
            <div
              data-testid="card-back-scroll"
              className={cn(
                useCarousel && activeTab === "examples"
                  ? "flex min-h-0 flex-1 flex-col"
                  : "pb-2"
              )}
            >
              <div className="shrink-0">
                <p
                  data-testid="study-card-meaning"
                  className={cn(
                    "text-center leading-snug text-foreground text-balance",
                    isReverse
                      ? cn("font-semibold tracking-tight", answerWordSizeClass)
                      : activeTab === "drill"
                        ? "text-base font-medium sm:text-lg"
                        : "text-[17px] font-medium sm:text-xl"
                  )}
                >
                  {isReverse ? item.w : item.tr}
                </p>

                {hasFullGlossExtra ? (
                  <p
                    data-testid="study-card-full-gloss"
                    className="mt-1 text-center text-sm leading-relaxed text-muted-foreground"
                  >
                    {item.tr}
                  </p>
                ) : null}

                {/* PV / GK / ED için sade, pil kutusuz Phrase DNA meta satırı */}
                {phraseDna ? (
                  <div
                    data-testid="phrase-dna-meta"
                    className="mt-1 space-y-0.5 text-center"
                  >
                    <p className="text-xs text-muted-foreground">
                      {phraseDna.metaParts.join(" · ")}
                    </p>
                    {phraseDna.intuition ? (
                      <p className="text-[11.5px] text-amber-700/90 dark:text-amber-400/90">
                        {item.pt} → {phraseDna.intuition}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                {/* PV / GK / ED için kayan göstergeli Örnekler / Kendini dene sekmesi */}
                {hasDrillTab ? (
                  <div
                    role="tablist"
                    aria-label="Kart çalışma görünümü"
                    onClick={(event) => event.stopPropagation()}
                    onPointerDown={(event) => event.stopPropagation()}
                    className="glass-track relative mt-2.5 grid grid-cols-2 gap-1 rounded-2xl p-1"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === "examples"}
                      data-testid="card-tab-examples"
                      onClick={() => handleTabSwitch("examples")}
                      className={cn(
                        "relative z-10 min-h-[40px] rounded-xl px-2 text-xs font-medium whitespace-nowrap transition-colors touch-manipulation select-none",
                        activeTab === "examples"
                          ? "text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {activeTab === "examples" ? (
                        <m.span
                          layoutId={`card-tab-bg-${item.id}`}
                          transition={SPRING_TAB}
                          className="absolute inset-0 -z-10 rounded-xl bg-white/95 shadow-sm ring-1 ring-black/[0.06] dark:bg-white/14 dark:ring-white/14"
                        />
                      ) : null}
                      Örnekler ({totalSentenceCount})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === "drill"}
                      data-testid="card-tab-drill"
                      onClick={() => handleTabSwitch("drill")}
                      className={cn(
                        "relative z-10 min-h-[40px] rounded-xl px-2 text-xs font-medium whitespace-nowrap transition-colors touch-manipulation select-none",
                        activeTab === "drill"
                          ? "text-amber-800 dark:text-amber-300"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {activeTab === "drill" ? (
                        <m.span
                          layoutId={`card-tab-bg-${item.id}`}
                          transition={SPRING_TAB}
                          className="absolute inset-0 -z-10 rounded-xl bg-amber-500/18 shadow-sm ring-1 ring-amber-500/40"
                        />
                      ) : null}
                      Kendini dene ({clozeDrills.length})
                    </button>
                  </div>
                ) : null}

                {/* Yatay slayt düzeninde kompakt açılır İpucu, Kelime ağı ve Blok röntgeni tetikleyicileri */}
                {useCarousel &&
                activeTab === "examples" &&
                (hasTipOrSiblings || canShowNetwork || canShowCarouselXray) ? (() => {
                  const allThreeTriggers =
                    hasTipOrSiblings && canShowCarouselXray && canShowNetwork;
                  const triggerSizing = allThreeTriggers
                    ? "px-2.5 sm:px-3 text-[11.5px] sm:text-xs gap-1 sm:gap-1.5"
                    : "px-3 text-xs gap-1.5";
                  return (
                  <div
                    data-testid="card-disclosure-strip"
                    className={cn(
                      "mt-2 flex flex-wrap items-center justify-center",
                      allThreeTriggers ? "gap-1 sm:gap-1.5" : "gap-1.5"
                    )}
                  >
                    {hasTipOrSiblings ? (
                      <button
                        type="button"
                        data-testid="card-tip-disclosure"
                        onClick={(event) => {
                          event.stopPropagation();
                          wordLookup?.closeLookup();
                          setNetworkOpen(false);
                          setXrayOpen(false);
                          setTipOpen((prev) => !prev);
                        }}
                        onPointerDown={(event) => event.stopPropagation()}
                        aria-expanded={tipOpen}
                        className={cn(
                          "inline-flex min-h-[36px] items-center rounded-full font-medium whitespace-nowrap transition-all touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                          triggerSizing,
                          tipOpen
                            ? "bg-amber-500/16 text-amber-800 ring-1 ring-amber-500/35 dark:text-amber-300"
                            : "glass-control text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {allThreeTriggers && tipDisclosureLabel.length > 8 ? (
                          <>
                            <span className="sm:hidden">
                              {hasTip ? "İpucu" : "Aile"}
                            </span>
                            <span className="hidden sm:inline">
                              {tipDisclosureLabel}
                            </span>
                          </>
                        ) : (
                          <span>{tipDisclosureLabel}</span>
                        )}
                        <ChevronDown
                          className={cn(
                            "h-3.5 w-3.5 transition-transform duration-200",
                            tipOpen && "rotate-180"
                          )}
                          aria-hidden="true"
                        />
                      </button>
                    ) : null}

                    {canShowCarouselXray ? (
                      <button
                        type="button"
                        data-testid="card-xray-disclosure"
                        onClick={(event) => {
                          event.stopPropagation();
                          wordLookup?.closeLookup();
                          setTipOpen(false);
                          setNetworkOpen(false);
                          setXrayOpen((prev) => !prev);
                        }}
                        onPointerDown={(event) => event.stopPropagation()}
                        aria-expanded={xrayOpen}
                        className={cn(
                          "inline-flex min-h-[36px] items-center rounded-full font-medium whitespace-nowrap transition-all touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                          triggerSizing,
                          xrayOpen
                            ? "bg-sky-500/16 text-sky-800 ring-1 ring-sky-500/35 dark:text-sky-300"
                            : "glass-control text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <Layers
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Blok röntgeni</span>
                      </button>
                    ) : null}

                    {canShowNetwork ? (
                      <button
                        type="button"
                        data-testid="card-network-disclosure"
                        onClick={(event) => {
                          event.stopPropagation();
                          wordLookup?.closeLookup();
                          setTipOpen(false);
                          setXrayOpen(false);
                          setNetworkOpen((prev) => !prev);
                        }}
                        onPointerDown={(event) => event.stopPropagation()}
                        aria-expanded={networkOpen}
                        className={cn(
                          "inline-flex min-h-[36px] items-center rounded-full font-medium whitespace-nowrap transition-all touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                          triggerSizing,
                          networkOpen
                            ? "bg-amber-500/16 text-amber-800 ring-1 ring-amber-500/35 dark:text-amber-300"
                            : "glass-control text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <GitBranch
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Kelime ağı</span>
                        {networkPreview && networkPreview.quickCount > 0 ? (
                          <span className="font-mono text-[11px] tabular-nums opacity-75">
                            · {networkPreview.quickCount}
                          </span>
                        ) : null}
                      </button>
                    ) : null}
                  </div>
                  );
                })() : null}
              </div>

              <div
                className={cn(
                  "mt-2",
                  useCarousel &&
                    activeTab === "examples" &&
                    "relative flex min-h-0 flex-1 flex-col"
                )}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {hasDrillTab && activeTab === "drill" ? (
                    <m.div
                      key="tab-drill"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <PhraseClozeDrill
                        key={item.id}
                        item={item}
                        drills={clozeDrills}
                        accent={accent}
                        rate={rate}
                        onManualSpeak={onManualSpeak}
                      />
                    </m.div>
                  ) : useCarousel ? (
                    <m.div
                      key="tab-examples-carousel"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      className="relative flex min-h-0 flex-1 flex-col"
                    >
                      <div
                        aria-hidden={
                          tipOpen || networkOpen || xrayOpen || undefined
                        }
                        className={cn(
                          "flex min-h-0 flex-1 flex-col transition-opacity duration-150",
                          (tipOpen || networkOpen || xrayOpen) &&
                            "pointer-events-none opacity-0"
                        )}
                      >
                        <SentenceCarousel
                          key={item.id}
                          item={item}
                          slides={slides}
                          accent={accent}
                          rate={rate}
                          readingMode={sentenceReadingMode}
                          onManualSpeak={onManualSpeak}
                          onActiveSpeakTextChange={onActiveExampleChange}
                          onActiveSlideChange={setActiveCarouselSlide}
                        />
                      </div>

                      {/* İpucu ve aile açılır katmanı: cümle sahnesini sıkıştırmadan ferah bir okuma alanı sunar */}
                      <AnimatePresence>
                        {tipOpen && hasTipOrSiblings ? (
                          <m.div
                            key="carousel-tip-overlay"
                            data-testid="card-tip-overlay"
                            initial={{ opacity: 0, y: 8, scale: 0.985 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 6, scale: 0.985 }}
                            transition={{
                              duration: 0.18,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            onClick={(event) => event.stopPropagation()}
                            onPointerDown={(event) => event.stopPropagation()}
                            style={{ willChange: "transform, opacity" }}
                            className="app-scroll absolute inset-0 z-20 flex flex-col overflow-y-auto overscroll-y-contain rounded-[22px] border border-border/80 bg-card px-4 py-3.5 text-left shadow-sm dark:bg-[#191916]"
                          >
                            {item.tip ? (
                              <div data-testid="study-card-tip">
                                <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-amber-700 dark:text-amber-400">
                                  {isPhrase ? "Kullanım ipucu" : "Not"}
                                </p>
                                <p className="mt-1 text-[13.5px] leading-relaxed text-foreground/90">
                                  {item.tip}
                                </p>
                              </div>
                            ) : null}

                            {phraseDna && phraseDna.siblings.length > 0 ? (
                              <div
                                data-testid="phrase-siblings"
                                className={cn(
                                  item.tip &&
                                    "mt-3.5 border-t border-border/60 pt-3"
                                )}
                              >
                                <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                                  {item.t === "PV"
                                    ? "Aynı fiil ailesinden"
                                    : "Aynı gruptan"}
                                </p>
                                <ul className="mt-2 space-y-1.5 text-[13px]">
                                  {phraseDna.siblings.map((sib) => {
                                    const targetItem = sameDeckById?.get(sib.id);
                                    if (targetItem && onOpenNetworkCard) {
                                      return (
                                        <li key={sib.id}>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              wordLookup?.closeLookup();
                                              setTipOpen(false);
                                              onOpenNetworkCard(
                                                targetItem,
                                                "sibling"
                                              );
                                            }}
                                            className="group flex min-h-[36px] w-full items-center justify-between gap-2 rounded-xl px-2 -mx-2 text-left text-muted-foreground transition-colors hover:bg-foreground/[0.05] hover:text-foreground"
                                          >
                                            <span className="font-medium text-foreground/92">
                                              {sib.w}
                                            </span>
                                            <span className="flex min-w-0 items-center gap-1">
                                              <span className="truncate text-right">
                                                {sib.shortTr}
                                              </span>
                                              <ChevronRight
                                                className="h-3.5 w-3.5 shrink-0 opacity-60 transition-transform group-hover:translate-x-0.5"
                                                aria-hidden="true"
                                              />
                                            </span>
                                          </button>
                                        </li>
                                      );
                                    }
                                    return (
                                      <li
                                        key={sib.id}
                                        className="flex items-baseline justify-between gap-3 text-muted-foreground"
                                      >
                                        <span className="font-medium text-foreground/92">
                                          {sib.w}
                                        </span>
                                        <span className="truncate text-right">
                                          {sib.shortTr}
                                        </span>
                                      </li>
                                    );
                                  })}
                                </ul>
                              </div>
                            ) : null}
                          </m.div>
                        ) : null}

                        {networkOpen &&
                        canShowNetwork &&
                        wordLookup?.bundle &&
                        onOpenNetworkCard ? (
                          <m.div
                            key="carousel-network-overlay"
                            initial={{ opacity: 0, y: 8, scale: 0.985 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 6, scale: 0.985 }}
                            transition={{
                              duration: 0.18,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            style={{ willChange: "transform, opacity" }}
                            className="absolute inset-0 z-20 flex flex-col overflow-hidden rounded-[22px] border border-border/80 bg-card px-4 py-3 text-left shadow-sm dark:bg-[#191916]"
                          >
                            <WordNetworkPanel
                              item={item}
                              bundle={wordLookup.bundle}
                              progress={progress}
                              accent={accent}
                              rate={rate}
                              readingMode={sentenceReadingMode}
                              onSelectCard={(target, via) => {
                                setNetworkOpen(false);
                                onOpenNetworkCard(target, via);
                              }}
                              onManualSpeak={onManualSpeak}
                              onClose={() => setNetworkOpen(false)}
                              variant="overlay"
                            />
                          </m.div>
                        ) : null}
                        {xrayOpen &&
                        canShowCarouselXray &&
                        activeSlideForXray ? (
                          <m.div
                            key="carousel-xray-overlay"
                            initial={{ opacity: 0, y: 8, scale: 0.985 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 6, scale: 0.985 }}
                            transition={{
                              duration: 0.18,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            style={{ willChange: "transform, opacity" }}
                            className="absolute inset-0 z-20 flex flex-col overflow-hidden rounded-[22px] border border-border/80 bg-card px-4 py-3 text-left shadow-sm dark:bg-[#191916]"
                          >
                            <SentenceXrayPanel
                              englishSentence={activeSlideForXray.en}
                              turkishSentence={activeSlideForXray.tr ?? ""}
                              dialogueTurns={activeSlideForXray.dialogueTurns}
                              targetWord={item.w}
                              contextItem={item}
                              bundle={wordLookup?.bundle ?? null}
                              accent={accent}
                              rate={rate}
                              onManualSpeak={onManualSpeak}
                              onClose={() => setXrayOpen(false)}
                              variant="overlay"
                            />
                          </m.div>
                        ) : null}
                      </AnimatePresence>
                    </m.div>
                  ) : (
                    <m.div
                      key="tab-examples-list"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    >
                      {item.ex ? (
                        <div
                          data-testid="study-card-example"
                          className="space-y-1 text-center"
                        >
                          <div className="flex items-start justify-center gap-1">
                            <p className="pt-2 text-[15px] leading-relaxed text-foreground/85">
                              &ldquo;
                              <InteractiveSentence
                                sentence={item.ex}
                                targetWord={item.w}
                                contextItem={item}
                                accent={accent}
                                rate={rate}
                                scopeKey={primaryListTrackingId}
                                readingMode={sentenceReadingMode}
                                activeWordIndex={
                                  primaryListSpeech.activeWordIndex
                                }
                                readingSpeedMode={primaryListSpeech.speedMode}
                              />
                              &rdquo;
                            </p>
                            <SpeakButton
                              text={item.ex}
                              trackingId={primaryListTrackingId}
                              accent={accent}
                              rate={rate}
                              size="sm"
                              testId="speak-example-btn"
                              ariaLabel="Örnek cümleyi dinle"
                              title="Örnek cümleyi dinle (E)"
                              onBeforeSpeak={onManualSpeak}
                              className="shrink-0"
                            />
                          </div>
                          {primaryListSpeech.isReading ? (
                            <div
                              aria-hidden="true"
                              data-testid="sentence-reading-progress"
                              data-active="true"
                              className="mx-auto h-[2px] w-full max-w-[320px] overflow-hidden rounded-full bg-foreground/[0.08]"
                            >
                              <div
                                style={{
                                  transform: `scaleX(${Math.max(0.03, Math.min(1, primaryListSpeech.progress))})`,
                                }}
                                className={cn(
                                  "h-full w-full origin-left rounded-full transition-transform duration-100 ease-out",
                                  primaryListSpeech.speedMode === "slow"
                                    ? "bg-sky-500 dark:bg-sky-400"
                                    : "bg-amber-500 dark:bg-amber-400"
                                )}
                              />
                            </div>
                          ) : null}
                          {item.ext ? (
                            <p
                              data-testid="study-card-example-tr"
                              className="text-sm leading-relaxed text-muted-foreground"
                            >
                              <AlignedTurkishSentence
                                text={item.ext}
                                scopeKey={primaryListTrackingId}
                                englishSentence={item.ex}
                                targetWord={item.w}
                                contextItem={item}
                                accent={accent}
                                rate={rate}
                                readingMode={sentenceReadingMode}
                              />
                            </p>
                          ) : null}
                          {!wordLookup?.hasUsedLookup ? (
                            <p
                              data-testid="word-tap-hint"
                              className="pt-1 text-[11px] text-muted-foreground/70"
                            >
                              İngilizce veya Türkçe kelimelere dokun
                            </p>
                          ) : null}

                          {canShowInlineXray && item.ex && item.ext ? (
                            <div className="pt-2 text-left">
                              <button
                                type="button"
                                data-testid="card-xray-disclosure"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  wordLookup?.closeLookup();
                                  setXrayOpen((prev) => !prev);
                                }}
                                onPointerDown={(event) =>
                                  event.stopPropagation()
                                }
                                aria-expanded={xrayOpen}
                                className={cn(
                                  "inline-flex min-h-[38px] w-full items-center justify-between gap-2 rounded-2xl px-3.5 text-xs font-medium transition-colors touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                                  xrayOpen
                                    ? "bg-sky-500/14 text-sky-800 ring-1 ring-sky-500/35 dark:text-sky-300"
                                    : "glass-control text-muted-foreground hover:text-foreground"
                                )}
                              >
                                <span className="inline-flex items-center gap-2">
                                  <Layers
                                    className="h-3.5 w-3.5 shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span>
                                    Blok röntgeni · Cümleyi öbeklere ayır
                                  </span>
                                </span>
                                {xrayOpen ? (
                                  <ChevronUp
                                    className="h-4 w-4 shrink-0"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <ChevronDown
                                    className="h-4 w-4 shrink-0"
                                    aria-hidden="true"
                                  />
                                )}
                              </button>

                              <AnimatePresence initial={false}>
                                {xrayOpen ? (
                                  <m.div
                                    key="inline-xray-body"
                                    initial={{ opacity: 0, y: -4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -4 }}
                                    transition={{ duration: 0.16 }}
                                    className="mt-2 rounded-2xl border border-border/70 bg-card/90 px-3.5 py-3 dark:bg-[#191916]"
                                  >
                                    <SentenceXrayPanel
                                      englishSentence={item.ex}
                                      turkishSentence={item.ext}
                                      targetWord={item.w}
                                      contextItem={item}
                                      bundle={wordLookup?.bundle ?? null}
                                      accent={accent}
                                      rate={rate}
                                      onManualSpeak={onManualSpeak}
                                      variant="inline"
                                    />
                                  </m.div>
                                ) : null}
                              </AnimatePresence>
                            </div>
                          ) : null}
                        </div>
                      ) : null}

                      {/* PV / GK / ED için Kullanım İpucu doğrudan görünür (Dikey liste modu) */}
                      {isPhrase && item.tip ? (
                        <div
                          data-testid="study-card-tip"
                          className="glass-panel mt-3 rounded-[20px] px-3.5 py-2.5"
                        >
                          <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                            Kullanım ipucu
                          </p>
                          <p className="mt-1 text-[13px] leading-relaxed text-foreground/85">
                            {item.tip}
                          </p>
                        </div>
                      ) : null}

                      {extraExamples ? (
                        <div
                          data-testid="study-card-extra-examples"
                          className="mt-3.5 space-y-3 border-t border-border/50 pt-3.5"
                        >
                          {extraExamples.map((example, idx) => (
                            <ExtraExampleRow
                              key={`${item.id}-ex-${idx}`}
                              example={example}
                              index={idx}
                              item={item}
                              accent={accent}
                              rate={rate}
                              readingMode={sentenceReadingMode}
                              onManualSpeak={onManualSpeak}
                            />
                          ))}
                        </div>
                      ) : null}

                      {/* PV ve ED için aynı aileden karşılaştırmalı kardeş ifadeler */}
                      {phraseDna && phraseDna.siblings.length > 0 ? (
                        <div
                          data-testid="phrase-siblings"
                          className="mt-4 border-t border-border/50 pt-3"
                        >
                          <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                            {item.t === "PV"
                              ? "Aynı fiil ailesinden"
                              : "Aynı gruptan"}
                          </p>
                          <ul className="mt-1.5 space-y-1 text-xs">
                            {phraseDna.siblings.map((sib) => {
                              const targetItem = sameDeckById?.get(sib.id);
                              if (targetItem && onOpenNetworkCard) {
                                return (
                                  <li key={sib.id}>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        wordLookup?.closeLookup();
                                        onOpenNetworkCard(targetItem, "sibling");
                                      }}
                                      className="group flex min-h-[36px] w-full items-center justify-between gap-2 rounded-xl px-2 -mx-2 text-left text-muted-foreground transition-colors hover:bg-foreground/[0.05] hover:text-foreground"
                                    >
                                      <span className="font-medium text-foreground/90">
                                        {sib.w}
                                      </span>
                                      <span className="flex min-w-0 items-center gap-1">
                                        <span className="truncate text-right">
                                          {sib.shortTr}
                                        </span>
                                        <ChevronRight
                                          className="h-3.5 w-3.5 shrink-0 opacity-60 transition-transform group-hover:translate-x-0.5"
                                          aria-hidden="true"
                                        />
                                      </span>
                                    </button>
                                  </li>
                                );
                              }
                              return (
                                <li
                                  key={sib.id}
                                  className="flex items-baseline justify-between gap-3 text-muted-foreground"
                                >
                                  <span className="font-medium text-foreground/90">
                                    {sib.w}
                                  </span>
                                  <span className="truncate text-right">
                                    {sib.shortTr}
                                  </span>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      ) : null}

                      {/* CEFR desteleri (A1–C2) için mevcut açılır Not düğmesi (Dikey liste modu) */}
                      {!isPhrase && item.tip ? (
                        <div className="mt-4">
                          <button
                            type="button"
                            data-testid="study-card-tip-toggle"
                            onClick={(event) => {
                              event.stopPropagation();
                              setTipOpen((prev) => !prev);
                            }}
                            onPointerDown={(event) => event.stopPropagation()}
                            aria-expanded={tipOpen}
                            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                          >
                            <span>Not</span>
                            {tipOpen ? (
                              <ChevronUp
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
                            ) : (
                              <ChevronDown
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                          <AnimatePresence initial={false}>
                            {tipOpen ? (
                              <m.p
                                key="cefr-tip-body"
                                data-testid="study-card-tip"
                                initial={{ opacity: 0, y: -4 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                transition={{ duration: 0.15 }}
                                className="mt-1.5 text-sm leading-relaxed text-muted-foreground"
                              >
                                {item.tip}
                              </m.p>
                            ) : null}
                          </AnimatePresence>
                        </div>
                      ) : null}

                      {/* Dikey liste / Kelime listesi detayında açılır Kelime ağı bölümü */}
                      {canShowNetwork &&
                      wordLookup?.bundle &&
                      onOpenNetworkCard ? (
                        <div className="mt-4 border-t border-border/50 pt-3">
                          <button
                            type="button"
                            data-testid="card-network-disclosure"
                            onClick={(event) => {
                              event.stopPropagation();
                              wordLookup.closeLookup();
                              setNetworkOpen((prev) => !prev);
                            }}
                            onPointerDown={(event) => event.stopPropagation()}
                            aria-expanded={networkOpen}
                            className={cn(
                              "inline-flex min-h-[40px] w-full items-center justify-between gap-2 rounded-2xl px-3.5 text-xs font-medium transition-colors touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                              networkOpen
                                ? "bg-amber-500/14 text-amber-800 ring-1 ring-amber-500/35 dark:text-amber-300"
                                : "glass-control text-muted-foreground hover:text-foreground"
                            )}
                          >
                            <span className="inline-flex items-center gap-2">
                              <GitBranch
                                className="h-3.5 w-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span>Kelime ağı · Aile ve bağlam</span>
                              {networkPreview &&
                              networkPreview.quickCount > 0 ? (
                                <span className="font-mono text-[11px] tabular-nums opacity-75">
                                  ({networkPreview.quickCount})
                                </span>
                              ) : null}
                            </span>
                            {networkOpen ? (
                              <ChevronUp
                                className="h-4 w-4 shrink-0"
                                aria-hidden="true"
                              />
                            ) : (
                              <ChevronDown
                                className="h-4 w-4 shrink-0"
                                aria-hidden="true"
                              />
                            )}
                          </button>

                          <AnimatePresence initial={false}>
                            {networkOpen ? (
                              <m.div
                                key="inline-network-body"
                                initial={{ opacity: 0, y: -4 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                transition={{ duration: 0.16 }}
                              >
                                <WordNetworkPanel
                                  item={item}
                                  bundle={wordLookup.bundle}
                                  progress={progress}
                                  accent={accent}
                                  rate={rate}
                                  readingMode={sentenceReadingMode}
                                  onSelectCard={onOpenNetworkCard}
                                  onManualSpeak={onManualSpeak}
                                  variant="inline"
                                />
                              </m.div>
                            ) : null}
                          </AnimatePresence>
                        </div>
                      ) : null}
                    </m.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </m.div>
        ) : null}
        </AnimatePresence>
      </div>
    </LayoutGroup>
  );
});
