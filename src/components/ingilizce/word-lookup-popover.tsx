"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ChevronRight, X } from "lucide-react";
import {
  analyzeSentenceChunks,
  lookupPhraseChunk,
  type SentenceChunkSpan,
} from "@/lib/ingilizce/phrase-chunks";
import {
  lookupEnglishWord,
  type WordComponentBreakdown,
  type WordLookupResult,
} from "@/lib/ingilizce/word-lookup";
import type { LexiconBundle, LexiconItem } from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { SpeakButton } from "./speak-button";

const LOOKUP_HINT_SEEN_KEY = "ingilizce.wordLookupSeen.v1";

interface ActiveWordLookup {
  id: string;
  result: WordLookupResult;
  sentence: string;
  chunk?: SentenceChunkSpan;
  /** Kullanıcı parça kırılımından tek kelimeye indiyse geri dönmek için üst kalıp */
  parentPhrase?: {
    result: WordLookupResult;
    chunk: SentenceChunkSpan;
  };
  anchorRect: {
    top: number;
    bottom: number;
    left: number;
    width: number;
  };
  accent: "en-US" | "en-GB";
  rate: 0.75 | 1;
}

interface WordLookupContextValue {
  bundle: LexiconBundle | null;
  activeTokenId: string | null;
  hasUsedLookup: boolean;
  openLookup: (params: {
    tokenId: string;
    word: string;
    sentence: string;
    wordIndex: number;
    isHighlighted: boolean;
    anchorEl: HTMLElement;
    contextItem?: LexiconItem;
    accent: "en-US" | "en-GB";
    rate: 0.75 | 1;
  }) => void;
  openChunkLookup: (params: {
    selectionId: string;
    chunk: SentenceChunkSpan;
    sentence: string;
    anchorEl: HTMLElement;
    accent: "en-US" | "en-GB";
    rate: 0.75 | 1;
  }) => void;
  closeLookup: () => void;
}

const WordLookupContext = createContext<WordLookupContextValue | null>(null);

export function useWordLookup(): WordLookupContextValue | null {
  return useContext(WordLookupContext);
}

export interface WordLookupProviderProps {
  bundle: LexiconBundle | null;
  children: ReactNode;
}

export function WordLookupProvider({
  bundle,
  children,
}: WordLookupProviderProps) {
  const [active, setActive] = useState<ActiveWordLookup | null>(null);
  const [hasUsedLookup, setHasUsedLookup] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.localStorage.getItem(LOOKUP_HINT_SEEN_KEY) === "1";
    } catch {
      return false;
    }
  });
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const markLookupUsed = useCallback(() => {
    if (!hasUsedLookup) {
      setHasUsedLookup(true);
      try {
        window.localStorage.setItem(LOOKUP_HINT_SEEN_KEY, "1");
      } catch {
        // Depolama erişilemiyorsa sessizce geç
      }
    }
  }, [hasUsedLookup]);

  const closeLookup = useCallback(() => {
    setActive(null);
  }, []);

  const openLookup = useCallback(
    ({
      tokenId,
      word,
      sentence,
      wordIndex,
      isHighlighted,
      anchorEl,
      contextItem,
      accent,
      rate,
    }: {
      tokenId: string;
      word: string;
      sentence: string;
      wordIndex: number;
      isHighlighted: boolean;
      anchorEl: HTMLElement;
      contextItem?: LexiconItem;
      accent: "en-US" | "en-GB";
      rate: 0.75 | 1;
    }) => {
      markLookupUsed();

      setActive((prev) => {
        if (prev && prev.id === tokenId && !prev.parentPhrase) {
          return null;
        }
        const rect = anchorEl.getBoundingClientRect();
        const result = lookupEnglishWord(word, bundle, {
          sentence,
          wordIndex,
          isHighlighted,
          contextItem,
        });
        return {
          id: tokenId,
          result,
          sentence,
          anchorRect: {
            top: rect.top,
            bottom: rect.bottom,
            left: rect.left,
            width: rect.width,
          },
          accent,
          rate,
        };
      });
    },
    [bundle, markLookupUsed]
  );

  const openChunkLookup = useCallback(
    ({
      selectionId,
      chunk,
      sentence,
      anchorEl,
      accent,
      rate,
    }: {
      selectionId: string;
      chunk: SentenceChunkSpan;
      sentence: string;
      anchorEl: HTMLElement;
      accent: "en-US" | "en-GB";
      rate: 0.75 | 1;
    }) => {
      markLookupUsed();

      setActive((prev) => {
        if (prev && prev.id === selectionId && !prev.parentPhrase) {
          return null;
        }
        const rect = anchorEl.getBoundingClientRect();
        const result = lookupPhraseChunk(chunk, bundle, sentence);
        return {
          id: selectionId,
          result,
          sentence,
          chunk,
          anchorRect: {
            top: rect.top,
            bottom: rect.bottom,
            left: rect.left,
            width: rect.width,
          },
          accent,
          rate,
        };
      });
    },
    [bundle, markLookupUsed]
  );

  const inspectComponent = useCallback(
    (component: WordComponentBreakdown, componentPos: number) => {
      setActive((prev) => {
        if (!prev || !prev.chunk) return prev;
        const wordIndex = prev.chunk.wordIndices[componentPos];
        const detailResult = lookupEnglishWord(component.surface, bundle, {
          sentence: prev.sentence,
          wordIndex,
        });
        return {
          ...prev,
          parentPhrase: {
            result: prev.result,
            chunk: prev.chunk,
          },
          result: detailResult,
        };
      });
    },
    [bundle]
  );

  const returnToParentPhrase = useCallback(() => {
    setActive((prev) => {
      if (!prev?.parentPhrase) return prev;
      return {
        ...prev,
        result: prev.parentPhrase.result,
        chunk: prev.parentPhrase.chunk,
        parentPhrase: undefined,
      };
    });
  }, []);

  // Dışarı tıklama, ESC, kaydırma veya pencere boyut değişiminde pop-up'ı temiz kapat
  useEffect(() => {
    if (!active) return;
    const openedAt = Date.now();

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (popoverRef.current?.contains(target)) return;
      if (target.closest('[data-word-token="true"]')) return;
      setActive(null);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setActive(null);
      }
    };

    const handleScroll = (event: Event) => {
      if (Date.now() - openedAt < 220) return;
      const target = event.target as Node | null;
      if (target && popoverRef.current?.contains(target)) return;
      setActive(null);
    };

    const handleResize = () => {
      setActive(null);
    };

    document.addEventListener("pointerdown", handlePointerDown, true);
    window.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("scroll", handleScroll, true);
    window.addEventListener("resize", handleResize);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
      window.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", handleResize);
    };
  }, [active]);

  const contextValue = useMemo<WordLookupContextValue>(
    () => ({
      bundle,
      activeTokenId: active?.id ?? null,
      hasUsedLookup,
      openLookup,
      openChunkLookup,
      closeLookup,
    }),
    [active?.id, bundle, closeLookup, hasUsedLookup, openChunkLookup, openLookup]
  );

  // Masaüstünde kelimeye/kalıba yapışık yüzen kart; mobilde (<640px) alt sabit sözlük kartı
  const layout = useMemo(() => {
    if (!active || typeof window === "undefined") return null;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isMobileSheet = vw < 640;

    if (isMobileSheet) {
      return {
        isMobileSheet: true as const,
        width: vw - 24,
        left: 12,
        arrowLeft: 0,
        placeAbove: true,
        top: 0,
        bottom: 12,
        maxHeight: Math.min(Math.round(vh * 0.68), 460),
      };
    }

    const margin = 12;
    const isPhraseCard = Boolean(
      active.result.isPhrase && active.result.components?.length
    );
    const width = Math.min(isPhraseCard ? 376 : 336, vw - margin * 2);
    const anchorCenter = active.anchorRect.left + active.anchorRect.width / 2;
    const left = Math.max(
      margin,
      Math.min(vw - width - margin, anchorCenter - width / 2)
    );
    const arrowLeft = Math.max(22, Math.min(width - 22, anchorCenter - left));
    const spaceAbove = active.anchorRect.top - margin - 10;
    const spaceBelow = vh - active.anchorRect.bottom - margin - 10;
    const neededHeight = isPhraseCard ? 320 : 210;
    const placeAbove =
      spaceAbove >= neededHeight || spaceAbove >= spaceBelow;
    const bottom = vh - active.anchorRect.top + 10;
    const top = active.anchorRect.bottom + 10;
    const availableSpace = placeAbove ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(180, Math.min(460, Math.floor(availableSpace)));

    return {
      isMobileSheet: false as const,
      width,
      left,
      arrowLeft,
      placeAbove,
      top,
      bottom,
      maxHeight,
    };
  }, [active]);

  const metaLine = useMemo(() => {
    if (!active) return "";
    const parts: string[] = [];
    if (active.result.isPhrase) {
      if (active.result.phraseCategoryLabel) {
        parts.push(active.result.phraseCategoryLabel);
      }
      if (active.result.track) {
        parts.push(active.result.track);
      }
      if (active.chunk?.isSeparable) {
        parts.push("ayrılabilir");
      }
      return parts.join(" · ");
    }

    if (active.result.inflectionLabel) {
      parts.push(active.result.inflectionLabel);
    }
    if (active.result.track) {
      parts.push(active.result.track);
    }
    if (active.result.pos) {
      parts.push(active.result.pos);
    }
    return parts.join(" · ");
  }, [active]);

  const singleInflectionExplainer = useMemo(() => {
    if (!active || active.result.isPhrase) return null;
    if (
      !active.result.isInflected ||
      !active.result.lemma ||
      active.result.lemma.toLowerCase() === active.result.surface.toLowerCase()
    ) {
      return null;
    }
    const label = active.result.inflectionLabel
      ? `${active.result.inflectionLabel} biçimi`
      : "çekimli biçimi";
    return {
      lemma: active.result.lemma,
      surface: active.result.surface,
      label,
    };
  }, [active]);

  const speakTarget = active
    ? active.result.speakText ?? active.result.surface
    : "";

  const popoverNode =
    typeof document !== "undefined"
      ? createPortal(
          <AnimatePresence>
            {active && layout ? (
              <motion.div
                key={
                  layout.isMobileSheet
                    ? "mobile-lookup-dock"
                    : "desktop-lookup-popover"
                }
                ref={popoverRef}
                role="dialog"
                aria-label={`${active.result.surface} Türkçe anlamı`}
                data-testid="word-lookup-popover"
                data-layout={layout.isMobileSheet ? "mobile-dock" : "floating"}
                data-is-phrase={active.result.isPhrase ? "true" : "false"}
                initial={
                  layout.isMobileSheet
                    ? { opacity: 0, y: 24, scale: 0.98 }
                    : {
                        opacity: 0,
                        scale: 0.94,
                        y: layout.placeAbove ? 6 : -6,
                      }
                }
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={
                  layout.isMobileSheet
                    ? { opacity: 0, y: 20, scale: 0.98 }
                    : {
                        opacity: 0,
                        scale: 0.96,
                        y: layout.placeAbove ? 4 : -4,
                      }
                }
                transition={{
                  type: "spring",
                  stiffness: 480,
                  damping: 36,
                  mass: 0.8,
                }}
                onClick={(event) => event.stopPropagation()}
                onPointerDown={(event) => event.stopPropagation()}
                style={
                  layout.isMobileSheet
                    ? {
                        position: "fixed",
                        left: "12px",
                        right: "12px",
                        bottom: "max(12px, env(safe-area-inset-bottom))",
                        maxHeight: `${layout.maxHeight}px`,
                      }
                    : {
                        position: "fixed",
                        left: `${layout.left}px`,
                        width: `${layout.width}px`,
                        maxHeight: `${layout.maxHeight}px`,
                        ...(layout.placeAbove
                          ? { bottom: `${layout.bottom}px` }
                          : { top: `${layout.top}px` }),
                        transformOrigin: `${layout.arrowLeft}px ${layout.placeAbove ? "100%" : "0%"}`,
                      }
                }
                className={cn(
                  "ingilizce-scope glass-sheet z-[150] flex flex-col rounded-[24px] px-4 py-3.5 text-popover-foreground"
                )}
              >
                {/* Masaüstü yüzen kart ok işareti */}
                {!layout.isMobileSheet ? (
                  <span
                    aria-hidden="true"
                    style={{ left: `${layout.arrowLeft}px` }}
                    className={cn(
                      "pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-border bg-popover",
                      layout.placeAbove
                        ? "-bottom-[6px] border-r border-b"
                        : "-top-[6px] border-t border-l"
                    )}
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="mx-auto mb-2.5 h-1.5 w-10 shrink-0 rounded-full bg-foreground/20"
                  />
                )}

                {/* Üst kalıba geri dönüş şeridi (parça incelemesindeyken) */}
                {active.parentPhrase ? (
                  <button
                    type="button"
                    data-testid="word-lookup-back-to-phrase"
                    onClick={returnToParentPhrase}
                    className="mb-1.5 -ml-1.5 inline-flex min-h-[34px] w-fit items-center gap-1.5 rounded-lg px-1.5 py-1 text-[12px] font-medium text-amber-700 transition-colors hover:bg-amber-500/12 dark:text-amber-400"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {active.parentPhrase.result.surface} kalıbına dön
                    </span>
                  </button>
                ) : null}

                {/* Sabit Başlık Satırı */}
                <div className="flex shrink-0 items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 pt-0.5">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <p
                        data-testid="word-lookup-headword"
                        className="break-words text-[16.5px] font-semibold leading-snug tracking-tight text-foreground"
                      >
                        {active.result.surface}
                      </p>
                      {active.result.isInflected &&
                      active.result.lemma &&
                      active.result.lemma.toLowerCase() !==
                        active.result.surface.toLowerCase() ? (
                        <span
                          data-testid="word-lookup-lemma"
                          className="shrink-0 font-mono text-[11.5px] text-amber-700 dark:text-amber-400"
                        >
                          → {active.result.lemma}
                        </span>
                      ) : null}
                    </div>
                    {metaLine ? (
                      <p
                        data-testid="word-lookup-meta"
                        className="mt-0.5 font-mono text-[11px] leading-snug text-muted-foreground"
                      >
                        {metaLine}
                      </p>
                    ) : null}
                  </div>

                  <div className="-mr-2 -mt-1.5 flex shrink-0 items-center">
                    <SpeakButton
                      text={speakTarget}
                      accent={active.accent}
                      rate={active.rate}
                      size="sm"
                      testId="word-lookup-speak"
                      ariaLabel={`${speakTarget} telaffuzunu dinle`}
                      title="Dinle"
                      className="h-11 w-11 min-h-[44px] min-w-[44px]"
                    />
                    <button
                      type="button"
                      data-testid="word-lookup-close"
                      onClick={closeLookup}
                      aria-label="Anlam penceresini kapat"
                      className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Kaydırılabilir Gövde */}
                <div className="app-scroll mt-2 min-h-0 flex-1 overflow-y-auto border-t border-border/65 pt-2.5 pr-0.5">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={`${active.id}-${active.parentPhrase ? `detail-${active.result.surface}` : "main"}`}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -3 }}
                      transition={{ duration: 0.16, ease: "easeOut" }}
                    >
                      {/* Birincil Türkçe anlam */}
                      <p
                        data-testid="word-lookup-meaning"
                        className={cn(
                          "text-[14.5px] font-medium leading-relaxed",
                          active.result.found
                            ? "text-foreground"
                            : "font-normal text-muted-foreground"
                        )}
                      >
                        {active.result.tr}
                      </p>

                      {/* Tekil çekimli kelimede kök ↔ biçim net açıklaması */}
                      {singleInflectionExplainer ? (
                        <p
                          data-testid="word-lookup-inflection-note"
                          className="mt-1.5 text-[12px] leading-snug text-muted-foreground"
                        >
                          <span className="font-mono text-foreground/80">
                            {singleInflectionExplainer.lemma}
                          </span>{" "}
                          kökünün {singleInflectionExplainer.label} (
                          <span className="font-medium text-foreground/85">
                            {singleInflectionExplainer.surface}
                          </span>
                          )
                        </p>
                      ) : null}

                      {/* Kalıp öğrenme / bağlam notu */}
                      {active.result.phraseNote ? (
                        <div
                          data-testid="word-lookup-note"
                          className="mt-2 rounded-xl border border-amber-500/20 bg-amber-500/[0.07] px-2.5 py-1.5 text-[12px] leading-snug text-amber-900 dark:text-amber-200/90"
                        >
                          {active.result.phraseNote}
                        </div>
                      ) : null}

                      {/* Çok kelimeli kalıp için PARÇA PARÇA KELİME KIRILIMI */}
                      {active.result.components &&
                      active.result.components.length > 0 ? (
                        <div
                          data-testid="word-lookup-components"
                          className="mt-3 border-t border-border/55 pt-2.5"
                        >
                          <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                            Parça parça anlamı
                          </p>
                          <div className="space-y-1.5">
                            {active.result.components.map((comp, idx) => {
                              const showLemmaArrow =
                                comp.isInflected &&
                                comp.lemma.toLowerCase() !==
                                  comp.surface.toLowerCase();
                              const compMeta = [
                                comp.inflectionLabel,
                                comp.pos,
                                comp.track,
                              ]
                                .filter(Boolean)
                                .join(" · ");

                              return (
                                <div
                                  key={`${comp.surface}-${idx}`}
                                  data-testid="word-lookup-component-row"
                                  className="glass-panel flex items-center gap-1 rounded-2xl pl-3 pr-1 py-1.5 transition-colors hover:border-foreground/18"
                                >
                                  <button
                                    type="button"
                                    onClick={() => inspectComponent(comp, idx)}
                                    aria-label={`${comp.surface} kelimesinin ayrıntılı anlamını incele`}
                                    className="group min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                                  >
                                    <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                                      <span className="text-[13.5px] font-semibold text-foreground">
                                        {comp.surface}
                                      </span>
                                      {showLemmaArrow ? (
                                        <span className="font-mono text-[11px] text-amber-700 dark:text-amber-400">
                                          → {comp.lemma}
                                        </span>
                                      ) : null}
                                      {compMeta ? (
                                        <span className="font-mono text-[10px] text-muted-foreground">
                                          · {compMeta}
                                        </span>
                                      ) : null}
                                    </div>
                                    <p className="mt-0.5 text-[12.5px] leading-snug text-foreground/85">
                                      {comp.tr}
                                    </p>
                                    {comp.roleNote ? (
                                      <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                                        {comp.roleNote}
                                      </p>
                                    ) : null}
                                  </button>

                                  <div className="flex shrink-0 items-center">
                                    <SpeakButton
                                      text={comp.surface}
                                      accent={active.accent}
                                      rate={active.rate}
                                      size="sm"
                                      ariaLabel={`${comp.surface} telaffuzunu dinle`}
                                      title={`${comp.surface} dinle`}
                                      className="h-9 w-9 min-h-[36px] min-w-[36px]"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => inspectComponent(comp, idx)}
                                      aria-label={`${comp.surface} detayına git`}
                                      className="inline-flex h-9 w-7 items-center justify-center rounded-lg text-muted-foreground/70 transition-colors hover:text-foreground"
                                    >
                                      <ChevronRight
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ) : null}

                      {/* Hedef kalıp bağlam notu (tekil kelime seçiliyken) */}
                      {!active.result.isPhrase && active.result.phraseContext ? (
                        <div
                          data-testid="word-lookup-phrase-context"
                          className="mt-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.08] px-2.5 py-1.5 text-[12px] leading-snug text-amber-900 dark:text-amber-200/95"
                        >
                          <span className="font-mono text-[10.5px] uppercase tracking-wider opacity-75">
                            Kalıp içinde:{" "}
                          </span>
                          <strong className="font-semibold">
                            {active.result.phraseContext.phrase}
                          </strong>{" "}
                          <span className="opacity-85">
                            — {active.result.phraseContext.tr}
                          </span>
                        </div>
                      ) : null}

                      {/* İkincil anlamlar (çok anlamlı / eşyazımlı tekil kelimeler için) */}
                      {active.result.alternatives.length > 0 ? (
                        <div
                          data-testid="word-lookup-alternatives"
                          className="mt-2 space-y-1 border-t border-border/50 pt-2"
                        >
                          {active.result.alternatives.map((alt, idx) => (
                            <p
                              key={`${alt.lemma}-${alt.pos ?? idx}`}
                              className="text-[12px] leading-snug text-muted-foreground"
                            >
                              <span className="font-mono text-[10.5px] text-foreground/65">
                                {[alt.pos, alt.track]
                                  .filter(Boolean)
                                  .join(" · ") || "diğer"}
                                :
                              </span>{" "}
                              <span>{alt.tr}</span>
                            </p>
                          ))}
                        </div>
                      ) : null}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>,
          document.body
        )
      : null;

  return (
    <WordLookupContext.Provider value={contextValue}>
      {children}
      {popoverNode}
    </WordLookupContext.Provider>
  );
}

export interface InteractiveSentenceProps {
  sentence: string;
  targetWord?: string;
  contextItem?: LexiconItem;
  accent: "en-US" | "en-GB";
  rate: 0.75 | 1;
  scopeKey: string;
}

/**
 * Cümleyi hedef ifade vurgusunu koruyarak hem tekil kelimelere hem de çok kelimeli
 * kalıp/deyim/phrasal verb bloklarına ayırır. Kalıp içindeki herhangi bir kelimeye
 * dokunulduğunda tüm parçalar birlikte seçilir ve alt kısımda parça parça kırılım açılır.
 */
export function InteractiveSentence({
  sentence,
  targetWord,
  contextItem,
  accent,
  rate,
  scopeKey,
}: InteractiveSentenceProps) {
  const lookup = useWordLookup();
  const [hoveredChunkId, setHoveredChunkId] = useState<string | null>(null);

  const analyzed = useMemo(
    () =>
      analyzeSentenceChunks(sentence, lookup?.bundle ?? null, {
        targetWord,
        contextItem,
      }),
    [sentence, lookup?.bundle, targetWord, contextItem]
  );

  const { tokens, chunks } = analyzed;

  // Bitişik aynı çok kelimeli kalıba ait ardışık tokenları tek bir kesintisiz sarmalayıcıda grupla
  type RenderSegment =
    | { kind: "single"; tokenIndex: number }
    | { kind: "contiguousChunk"; chunk: SentenceChunkSpan; tokenIndices: number[] };

  const segments = useMemo<RenderSegment[]>(() => {
    const out: RenderSegment[] = [];
    let i = 0;
    while (i < tokens.length) {
      const tok = tokens[i];
      const chunk = tok.isWord && tok.chunkId ? chunks.get(tok.chunkId) : undefined;
      if (chunk && !chunk.isSeparable) {
        const groupIndices: number[] = [i];
        let j = i + 1;
        while (j + 1 < tokens.length) {
          const gapTok = tokens[j];
          const nextTok = tokens[j + 1];
          if (
            !gapTok.isWord &&
            /^\s+$/.test(gapTok.text) &&
            nextTok.isWord &&
            nextTok.chunkId === chunk.id
          ) {
            groupIndices.push(j, j + 1);
            j += 2;
          } else {
            break;
          }
        }
        if (groupIndices.length >= 3) {
          out.push({ kind: "contiguousChunk", chunk, tokenIndices: groupIndices });
          i = j;
          continue;
        }
      }
      out.push({ kind: "single", tokenIndex: i });
      i += 1;
    }
    return out;
  }, [tokens, chunks]);

  return (
    <>
      {segments.map((seg, segIdx) => {
        if (seg.kind === "contiguousChunk") {
          const { chunk, tokenIndices } = seg;
          const selectionId = `${scopeKey}-${chunk.id}`;
          const isSelected = lookup?.activeTokenId === selectionId;
          const isChunkHovered = hoveredChunkId === chunk.id && !isSelected;
          const isTargetChunk = tokenIndices.some((ti) => tokens[ti].isHighlighted);

          return (
            <span
              key={`${scopeKey}-grp-${segIdx}-${chunk.id}`}
              onMouseEnter={() => setHoveredChunkId(chunk.id)}
              onMouseLeave={() =>
                setHoveredChunkId((prev) => (prev === chunk.id ? null : prev))
              }
              className={cn(
                "inline rounded-[6px] px-[3px] -mx-[3px] py-[0.5px] transition-colors duration-150 [box-decoration-break:clone]",
                isTargetChunk
                  ? "font-semibold text-foreground underline decoration-amber-500/55 decoration-[1.5px] underline-offset-[4px]"
                  : "underline decoration-dotted decoration-foreground/30 decoration-[1.25px] underline-offset-[4px]",
                isChunkHovered && "bg-amber-500/14 text-foreground",
                isSelected &&
                  "bg-amber-500/24 text-amber-900 no-underline ring-1 ring-amber-500/45 dark:bg-amber-500/24 dark:text-amber-300"
              )}
            >
              {tokenIndices.map((ti) => {
                const token = tokens[ti];
                if (!token.isWord) {
                  return <span key={`${scopeKey}-t-${ti}`}>{token.text}</span>;
                }
                return (
                  <button
                    key={`${scopeKey}-w-${ti}-${token.text.toLowerCase()}`}
                    type="button"
                    data-word-token="true"
                    data-chunk-id={chunk.id}
                    data-chunk-canonical={chunk.canonical}
                    data-phrase-selected={isSelected ? "true" : undefined}
                    aria-label={`${chunk.surface} kalıbının anlamını gör`}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={(event) => {
                      event.stopPropagation();
                      lookup?.openChunkLookup({
                        selectionId,
                        chunk,
                        sentence,
                        anchorEl:
                          (event.currentTarget.parentElement as HTMLElement) ??
                          event.currentTarget,
                        accent,
                        rate,
                      });
                    }}
                    className="inline cursor-pointer bg-transparent align-baseline text-inherit [font:inherit] [text-decoration:inherit] touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
                  >
                    {token.text}
                  </button>
                );
              })}
            </span>
          );
        }

        const idx = seg.tokenIndex;
        const token = tokens[idx];
        if (!token.isWord) {
          return token.isHighlighted ? (
            <strong
              key={`${scopeKey}-t-${idx}`}
              className="font-semibold text-foreground"
            >
              {token.text}
            </strong>
          ) : (
            <span key={`${scopeKey}-t-${idx}`}>{token.text}</span>
          );
        }

        const chunk = token.chunkId ? chunks.get(token.chunkId) : undefined;
        const selectionId = chunk
          ? `${scopeKey}-${chunk.id}`
          : `${scopeKey}-w-${idx}-${token.text.toLowerCase()}`;
        const isSelected = lookup?.activeTokenId === selectionId;
        const isChunkHovered = Boolean(
          chunk && hoveredChunkId === chunk.id && !isSelected
        );

        return (
          <button
            key={`${scopeKey}-w-${idx}-${token.text.toLowerCase()}`}
            type="button"
            data-word-token="true"
            data-chunk-id={chunk?.id}
            data-chunk-canonical={chunk?.canonical}
            data-phrase-selected={chunk && isSelected ? "true" : undefined}
            aria-label={
              chunk
                ? `${chunk.surface} kalıbının anlamını gör`
                : `${token.text} kelimesinin anlamını gör`
            }
            onPointerDown={(event) => event.stopPropagation()}
            onMouseEnter={() => {
              if (chunk) setHoveredChunkId(chunk.id);
            }}
            onMouseLeave={() => {
              if (chunk) {
                setHoveredChunkId((prev) => (prev === chunk.id ? null : prev));
              }
            }}
            onClick={(event) => {
              event.stopPropagation();
              if (chunk) {
                lookup?.openChunkLookup({
                  selectionId,
                  chunk,
                  sentence,
                  anchorEl: event.currentTarget,
                  accent,
                  rate,
                });
              } else {
                lookup?.openLookup({
                  tokenId: selectionId,
                  word: token.text,
                  sentence,
                  wordIndex: token.wordIndex,
                  isHighlighted: token.isHighlighted,
                  anchorEl: event.currentTarget,
                  contextItem,
                  accent,
                  rate,
                });
              }
            }}
            className={cn(
              "inline cursor-pointer rounded-[6px] px-[2px] -mx-[2px] align-baseline transition-colors duration-150 touch-manipulation",
              "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
              token.isHighlighted
                ? "font-semibold text-foreground underline decoration-amber-500/55 decoration-[1.5px] underline-offset-[4px] hover:bg-amber-500/18 hover:decoration-amber-500"
                : chunk
                  ? "underline decoration-dotted decoration-foreground/30 decoration-[1.25px] underline-offset-[4px] hover:bg-amber-500/14 hover:text-foreground"
                  : "hover:bg-amber-500/14 hover:text-foreground",
              isChunkHovered && "bg-amber-500/14 text-foreground",
              isSelected &&
                "bg-amber-500/24 text-amber-900 no-underline ring-1 ring-amber-500/45 dark:bg-amber-500/24 dark:text-amber-300"
            )}
          >
            {token.text}
          </button>
        );
      })}
    </>
  );
}
