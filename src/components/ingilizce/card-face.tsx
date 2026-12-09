"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { ChevronDown, ChevronUp } from "lucide-react";
import { formatTurkishPrompt } from "@/lib/ingilizce/highlight";
import {
  buildClozeDrills,
  getPhraseDna,
  isPhraseTrack,
  parseDialogueTurns,
} from "@/lib/ingilizce/phrase-drill";
import { buildSentenceSlides } from "@/lib/ingilizce/sentence-slides";
import type {
  CardDirection,
  ExampleKind,
  ExampleLayoutMode,
  LexiconExample,
  LexiconItem,
} from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { PhraseClozeDrill } from "./phrase-cloze-drill";
import { SentenceCarousel } from "./sentence-carousel";
import { SpeakButton } from "./speak-button";
import {
  InteractiveSentence,
  useWordLookup,
} from "./word-lookup-popover";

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

function ExtraExampleRow({
  example,
  index,
  item,
  accent,
  rate,
  onManualSpeak,
}: {
  example: LexiconExample;
  index: number;
  item: LexiconItem;
  accent: "en-US" | "en-GB";
  rate: 0.75 | 1;
  onManualSpeak?: () => void;
}) {
  const meta = EXAMPLE_KIND_META[example.k];
  const heading = example.l ? `${meta.label} · ${example.l}` : meta.label;
  const dialogueTurns =
    example.k === "dial" ? parseDialogueTurns(example.en, example.tr) : null;

  if (example.k === "dial" && dialogueTurns) {
    const speakableDialogue = dialogueTurns.map((t) => t.en).join(" ");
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
            {heading}
          </p>
          <SpeakButton
            text={speakableDialogue}
            dialogue={dialogueTurns.map((t) => ({
              speaker: t.speaker,
              text: t.en,
            }))}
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
          {dialogueTurns.map((turn) => (
            <div key={turn.speaker} className="flex items-start gap-2">
              <span
                aria-hidden="true"
                className="mt-0.5 w-4 shrink-0 font-mono text-[11px] font-semibold text-muted-foreground"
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
                  />
                </p>
                <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground">
                  {turn.tr}
                </p>
              </div>
            </div>
          ))}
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
            {heading}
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
            />
          </p>
          <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">
            {example.tr}
          </p>
          {example.n ? (
            <p className="mt-1 text-xs leading-relaxed text-amber-700 dark:text-amber-300/85">
              {example.n}
            </p>
          ) : null}
        </div>
        <SpeakButton
          text={example.en}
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
}

export interface CardFaceProps {
  item: LexiconItem;
  revealed: boolean;
  accent: "en-US" | "en-GB";
  rate: 0.75 | 1;
  direction?: CardDirection;
  exampleLayout?: ExampleLayoutMode;
  compact?: boolean;
  sameDeckItems?: readonly LexiconItem[];
  onHeaderCollapse?: () => void;
  onManualSpeak?: () => void;
  onActiveExampleChange?: (text: string | undefined) => void;
}

export function CardFace({
  item,
  revealed,
  accent,
  rate,
  direction = "en-tr",
  exampleLayout = "carousel",
  compact = false,
  sameDeckItems,
  onHeaderCollapse,
  onManualSpeak,
  onActiveExampleChange,
}: CardFaceProps) {
  const [tipOpen, setTipOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"examples" | "drill">("examples");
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

  // Dikey liste modunda veya slayt yokken E kısayolunu ana örnekle senkron tut.
  useEffect(() => {
    if (!useCarousel || activeTab !== "examples") {
      onActiveExampleChange?.(item.ex);
    }
  }, [activeTab, item.ex, onActiveExampleChange, useCarousel]);

  const handleTabSwitch = (nextTab: "examples" | "drill") => {
    wordLookup?.closeLookup();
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
              onBeforeSpeak={onManualSpeak}
            />
          </div>
        ) : null}

        {/* Ön yüz / Üst kelime başlığı (anlam açıkken yalnızca bu başlığa dokununca ön yüze döner) */}
        <motion.div
          layout="position"
          transition={{
            layout: {
              type: "spring",
              stiffness: 320,
              damping: 31,
              mass: 0.9,
            },
          }}
          style={{ willChange: "transform" }}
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
                <motion.p
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="mt-1.5 text-xs text-muted-foreground"
                >
                  {phraseDna.metaParts[0]}
                </motion.p>
              ) : null}

              {!revealed && !compact ? (
                <motion.p
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
                  className="mt-5 text-xs text-muted-foreground/60"
                >
                  Anlamı görmek için dokun
                </motion.p>
              ) : null}
            </div>
          )}
        </motion.div>

        {/* Arka yüz: popLayout ile kapanırken akıştan anında çıkar, üst başlık merkeze pürüzsüz kayar */}
        <AnimatePresence mode="popLayout" initial={false}>
          {revealed ? (
            <motion.div
              key="card-back-panel"
              data-testid="study-card-back"
              data-example-layout={useCarousel ? "carousel" : "list"}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{
                opacity: 0,
                y: 12,
                transition: { duration: 0.14, ease: "easeOut" },
              }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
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
                        <motion.span
                          layoutId={`card-tab-bg-${item.id}`}
                          transition={{
                            type: "spring",
                            stiffness: 480,
                            damping: 38,
                          }}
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
                        <motion.span
                          layoutId={`card-tab-bg-${item.id}`}
                          transition={{
                            type: "spring",
                            stiffness: 480,
                            damping: 38,
                          }}
                          className="absolute inset-0 -z-10 rounded-xl bg-amber-500/18 shadow-sm ring-1 ring-amber-500/40"
                        />
                      ) : null}
                      Kendini dene ({clozeDrills.length})
                    </button>
                  </div>
                ) : null}

                {/* Yatay slayt düzeninde kompakt açılır İpucu / Aile tetikleyicisi */}
                {useCarousel && activeTab === "examples" && hasTipOrSiblings ? (
                  <div className="mt-2 flex justify-center">
                    <button
                      type="button"
                      data-testid="card-tip-disclosure"
                      onClick={(event) => {
                        event.stopPropagation();
                        wordLookup?.closeLookup();
                        setTipOpen((prev) => !prev);
                      }}
                      onPointerDown={(event) => event.stopPropagation()}
                      aria-expanded={tipOpen}
                      className={cn(
                        "inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-all touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                        tipOpen
                          ? "bg-amber-500/16 text-amber-800 ring-1 ring-amber-500/35 dark:text-amber-300"
                          : "glass-control text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <span>{tipDisclosureLabel}</span>
                      <ChevronDown
                        className={cn(
                          "h-3.5 w-3.5 transition-transform duration-200",
                          tipOpen && "rotate-180"
                        )}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                ) : null}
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
                    <motion.div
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
                    </motion.div>
                  ) : useCarousel ? (
                    <motion.div
                      key="tab-examples-carousel"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      className="relative flex min-h-0 flex-1 flex-col"
                    >
                      <SentenceCarousel
                        key={item.id}
                        item={item}
                        slides={slides}
                        accent={accent}
                        rate={rate}
                        onManualSpeak={onManualSpeak}
                        onActiveSpeakTextChange={onActiveExampleChange}
                      />

                      {/* İpucu ve aile açılır katmanı: cümle sahnesini sıkıştırmadan ferah bir okuma alanı sunar */}
                      <AnimatePresence>
                        {tipOpen && hasTipOrSiblings ? (
                          <motion.div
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
                            className="glass-sheet app-scroll absolute inset-0 z-20 flex flex-col overflow-y-auto overscroll-y-contain rounded-[22px] px-4 py-3.5 text-left"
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
                                  {phraseDna.siblings.map((sib) => (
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
                                  ))}
                                </ul>
                              </div>
                            ) : null}
                          </motion.div>
                        ) : null}
                      </AnimatePresence>
                    </motion.div>
                  ) : (
                    <motion.div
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
                                scopeKey={`${item.id}-primary`}
                              />
                              &rdquo;
                            </p>
                            <SpeakButton
                              text={item.ex}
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
                          {item.ext ? (
                            <p className="text-sm leading-relaxed text-muted-foreground">
                              {item.ext}
                            </p>
                          ) : null}
                          {!wordLookup?.hasUsedLookup ? (
                            <p
                              data-testid="word-tap-hint"
                              className="pt-1 text-[11px] text-muted-foreground/70"
                            >
                              Anlamı için cümledeki kelimelere dokun
                            </p>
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
                            {phraseDna.siblings.map((sib) => (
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
                            ))}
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
                              <motion.p
                                key="cefr-tip-body"
                                data-testid="study-card-tip"
                                initial={{ opacity: 0, y: -4 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                transition={{ duration: 0.15 }}
                                className="mt-1.5 text-sm leading-relaxed text-muted-foreground"
                              >
                                {item.tip}
                              </motion.p>
                            ) : null}
                          </AnimatePresence>
                        </div>
                      ) : null}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        ) : null}
        </AnimatePresence>
      </div>
    </LayoutGroup>
  );
}
