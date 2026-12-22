"use client";

import {
  createContext,
  memo,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  AnimatePresence,
  m,
  useDragControls,
  type PanInfo,
} from "motion/react";
import {
  ArrowLeft,
  ArrowUpRight,
  BookmarkPlus,
  Check,
  ChevronRight,
  X,
} from "lucide-react";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import { evaluateLookupWeakEligibility } from "@/lib/ingilizce/lookup-weak-words";
import {
  shouldCloseOnViewportResize,
  shouldDismissSheetDrag,
  SPRING_POPOVER,
  SPRING_SHEET,
} from "@/lib/ingilizce/motion-presets";
import {
  analyzeSentenceChunks,
  lookupPhraseChunk,
  type SentenceChunkSpan,
} from "@/lib/ingilizce/phrase-chunks";
import {
  translateEnglishRange,
  translateTurkishRange,
} from "@/lib/ingilizce/range-translation";
import {
  assignImportantWordTones,
  resolveWordReadingState,
  type ImportantWordTone,
} from "@/lib/ingilizce/sentence-tracker";
import {
  speakText,
  unlockAudioPlayback,
  type SpeakSpeedMode,
} from "@/lib/ingilizce/speech";
import {
  alignSelectionToTurkish,
  buildBidirectionalSentenceAlignment,
  buildEnglishSelectionId,
  tokenizeTurkishSentence,
  type BidirectionalEnglishTarget,
  type BidirectionalSentenceAlignment,
  type TurkishAlignmentTone,
} from "@/lib/ingilizce/turkish-alignment";
import {
  lookupEnglishWord,
  type WordComponentBreakdown,
  type WordLookupResult,
} from "@/lib/ingilizce/word-lookup";
import {
  resolveLexiconCardForLookup,
  type NetworkJumpReason,
} from "@/lib/ingilizce/word-network";
import type {
  CustomWeakWord,
  LexiconBundle,
  LexiconItem,
  ProgressRecord,
  SentenceReadingMode,
} from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { SpeakButton } from "./speak-button";
import { useSentenceRangeDrag } from "./use-sentence-range-drag";

const LOOKUP_HINT_SEEN_KEY = "ingilizce.wordLookupSeen.v1";

export interface ActiveWordSelection {
  scopeKey: string;
  tokenId: string;
  tone: TurkishAlignmentTone;
  result: WordLookupResult;
  sentence: string;
  wordIndex?: number;
  isHighlighted?: boolean;
  contextItem?: LexiconItem;
  chunk?: SentenceChunkSpan;
  sourceDirection?: "en-to-tr" | "tr-to-en";
  isRangeSelection?: boolean;
  selectedEnglishWordIndices?: number[];
  matchedTurkishWordIndices?: number[];
  matchedTurkishPhrase?: string;
}

interface ActiveWordLookup {
  id: string;
  scopeKey: string;
  selectionTone: TurkishAlignmentTone;
  result: WordLookupResult;
  sentence: string;
  turkishSentence?: string;
  wordIndex?: number;
  isHighlighted?: boolean;
  contextItem?: LexiconItem;
  chunk?: SentenceChunkSpan;
  sourceDirection: "en-to-tr" | "tr-to-en";
  isRangeSelection?: boolean;
  selectedEnglishWordIndices?: number[];
  matchedTurkishWordIndices?: number[];
  matchedTurkishPhrase?: string;
  preferBelow?: boolean;
  /** Kullanıcı parça kırılımından tek kelimeye indiyse geri dönmek için üst kalıp */
  parentPhrase?: {
    result: WordLookupResult;
    chunk: SentenceChunkSpan;
    matchedTurkishWordIndices?: number[];
    matchedTurkishPhrase?: string;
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

export type WordLookupCardNavigator = (
  item: LexiconItem,
  via: NetworkJumpReason
) => void;

interface WordLookupActionsValue {
  bundle: LexiconBundle | null;
  hasUsedLookup: boolean;
  hapticsEnabled: boolean;
  openLookup: (params: {
    tokenId: string;
    scopeKey: string;
    selectionTone: TurkishAlignmentTone;
    word: string;
    sentence: string;
    turkishSentence?: string;
    wordIndex: number;
    isHighlighted: boolean;
    anchorEl: HTMLElement;
    contextItem?: LexiconItem;
    accent: "en-US" | "en-GB";
    rate: 0.75 | 1;
  }) => void;
  openChunkLookup: (params: {
    selectionId: string;
    scopeKey: string;
    selectionTone: TurkishAlignmentTone;
    chunk: SentenceChunkSpan;
    sentence: string;
    turkishSentence?: string;
    isHighlighted?: boolean;
    contextItem?: LexiconItem;
    anchorEl: HTMLElement;
    accent: "en-US" | "en-GB";
    rate: 0.75 | 1;
  }) => void;
  openReverseLookup: (params: {
    target: BidirectionalEnglishTarget;
    scopeKey: string;
    readingMode: SentenceReadingMode;
    sentence: string;
    turkishSentence?: string;
    contextItem?: LexiconItem;
    anchorEl: HTMLElement;
    accent: "en-US" | "en-GB";
    rate: 0.75 | 1;
  }) => void;
  openRangeLookup: (params: {
    scopeKey: string;
    direction: "en-to-tr" | "tr-to-en";
    englishSentence: string;
    turkishSentence?: string;
    startWordIndex: number;
    endWordIndex: number;
    targetWord?: string;
    contextItem?: LexiconItem;
    anchorEl: HTMLElement;
    accent: "en-US" | "en-GB";
    rate: 0.75 | 1;
    autoSpeak?: boolean;
  }) => void;
  setRangeSelecting: (locked: boolean) => void;
  closeLookup: () => void;
  isLookupOpen: () => boolean;
  registerCardNavigator: (handler: WordLookupCardNavigator) => () => void;
}

interface WordLookupSelectionValue {
  activeTokenId: string | null;
  activeSelection: ActiveWordSelection | null;
}

const WordLookupActionsContext = createContext<WordLookupActionsValue | null>(
  null
);
const WordLookupSelectionContext =
  createContext<WordLookupSelectionValue | null>(null);
const WordLookupRangeLockContext = createContext<boolean>(false);

/**
 * Kararlı eylem ve sözlük bağlamı: kelime tıklandığında StudyScreen, SwipeCard,
 * CardFace ve SentenceCarousel gereksiz yere yeniden çizilmez.
 */
export function useWordLookup(): WordLookupActionsValue | null {
  return useContext(WordLookupActionsContext);
}

/**
 * Cümle içi basılı tutup sürükleyerek aralık seçimi aktifken kart ve slayt
 * yatay kaydırmasını geçici olarak kilitlemek için hafif durum kancası.
 */
export function useIsRangeSelecting(): boolean {
  return useContext(WordLookupRangeLockContext);
}

/**
 * Aktif ekranın (StudyScreen / WordList) cümle içi sözlük popover'ından
 * doğrudan ilgili kelime kartına zıplamayı açmasını sağlar.
 */
export function useRegisterWordLookupCardNavigator(
  handler: WordLookupCardNavigator | null
): void {
  const lookup = useWordLookup();
  const register = lookup?.registerCardNavigator;
  useEffect(() => {
    if (!register || !handler) return;
    return register(handler);
  }, [handler, register]);
}

/**
 * Yalnızca seçili kelime/karşılık vurgusunu gösteren bileşenler (InteractiveSentence
 * ve AlignedTurkishSentence) tarafından dinlenen hafif seçim bağlamı.
 */
function useWordLookupSelection(): WordLookupSelectionValue | null {
  return useContext(WordLookupSelectionContext);
}

export type AddWeakWordHandler = (
  entry:
    | { kind: "lexicon"; id: string }
    | { kind: "custom"; customWord: CustomWeakWord }
) => void;

export interface WordLookupProviderProps {
  bundle: LexiconBundle | null;
  progress?: Record<string, ProgressRecord>;
  onAddWeakWord?: AddWeakWordHandler;
  onRemoveWeakWord?: (id: string) => void;
  hapticsEnabled?: boolean;
  children: ReactNode;
}

export function WordLookupProvider({
  bundle,
  progress,
  onAddWeakWord,
  onRemoveWeakWord,
  hapticsEnabled = true,
  children,
}: WordLookupProviderProps) {
  const [active, setActive] = useState<ActiveWordLookup | null>(null);
  const [isRangeSelecting, setRangeSelecting] = useState(false);
  const activeRef = useRef<ActiveWordLookup | null>(null);
  activeRef.current = active;
  const [hasUsedLookup, setHasUsedLookup] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.localStorage.getItem(LOOKUP_HINT_SEEN_KEY) === "1";
    } catch {
      return false;
    }
  });
  const hasUsedLookupRef = useRef(hasUsedLookup);
  hasUsedLookupRef.current = hasUsedLookup;
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const sheetDragControls = useDragControls();
  const navigatorStackRef = useRef<WordLookupCardNavigator[]>([]);
  const [navigatorVersion, setNavigatorVersion] = useState(0);

  const registerCardNavigator = useCallback(
    (handler: WordLookupCardNavigator) => {
      navigatorStackRef.current = [...navigatorStackRef.current, handler];
      setNavigatorVersion((v) => v + 1);
      return () => {
        navigatorStackRef.current = navigatorStackRef.current.filter(
          (fn) => fn !== handler
        );
        setNavigatorVersion((v) => v + 1);
      };
    },
    []
  );

  const markLookupUsed = useCallback(() => {
    if (!hasUsedLookupRef.current) {
      hasUsedLookupRef.current = true;
      setHasUsedLookup(true);
      try {
        window.localStorage.setItem(LOOKUP_HINT_SEEN_KEY, "1");
      } catch {
        // Depolama erişilemiyorsa sessizce geç
      }
    }
  }, []);

  const closeLookup = useCallback(() => {
    activeRef.current = null;
    setActive(null);
  }, []);

  const isLookupOpen = useCallback(() => Boolean(activeRef.current), []);

  const handleMobileDockDragEnd = useCallback(
    (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      if (
        shouldDismissSheetDrag(info.offset.y, info.velocity.y, {
          distanceThreshold: 68,
          velocityThreshold: 360,
        })
      ) {
        closeLookup();
      }
    },
    [closeLookup]
  );

  const openLookup = useCallback(
    ({
      tokenId,
      scopeKey,
      selectionTone,
      word,
      sentence,
      turkishSentence,
      wordIndex,
      isHighlighted,
      anchorEl,
      contextItem,
      accent,
      rate,
    }: {
      tokenId: string;
      scopeKey: string;
      selectionTone: TurkishAlignmentTone;
      word: string;
      sentence: string;
      turkishSentence?: string;
      wordIndex: number;
      isHighlighted: boolean;
      anchorEl: HTMLElement;
      contextItem?: LexiconItem;
      accent: "en-US" | "en-GB";
      rate: 0.75 | 1;
    }) => {
      markLookupUsed();

      const current = activeRef.current;
      if (current && current.id === tokenId && !current.parentPhrase) {
        activeRef.current = null;
        setActive(null);
        return;
      }

      const rect = anchorEl.getBoundingClientRect();
      const result = lookupEnglishWord(word, bundle, {
        sentence,
        wordIndex,
        isHighlighted,
        contextItem,
      });
      const next: ActiveWordLookup = {
        id: tokenId,
        scopeKey,
        selectionTone,
        result,
        sentence,
        turkishSentence,
        wordIndex,
        isHighlighted,
        contextItem,
        sourceDirection: "en-to-tr",
        anchorRect: {
          top: rect.top,
          bottom: rect.bottom,
          left: rect.left,
          width: rect.width,
        },
        accent,
        rate,
      };
      activeRef.current = next;
      setActive(next);
    },
    [bundle, markLookupUsed]
  );

  const openChunkLookup = useCallback(
    ({
      selectionId,
      scopeKey,
      selectionTone,
      chunk,
      sentence,
      turkishSentence,
      isHighlighted,
      contextItem,
      anchorEl,
      accent,
      rate,
    }: {
      selectionId: string;
      scopeKey: string;
      selectionTone: TurkishAlignmentTone;
      chunk: SentenceChunkSpan;
      sentence: string;
      turkishSentence?: string;
      isHighlighted?: boolean;
      contextItem?: LexiconItem;
      anchorEl: HTMLElement;
      accent: "en-US" | "en-GB";
      rate: 0.75 | 1;
    }) => {
      markLookupUsed();

      const current = activeRef.current;
      if (current && current.id === selectionId && !current.parentPhrase) {
        activeRef.current = null;
        setActive(null);
        return;
      }

      const rect = anchorEl.getBoundingClientRect();
      const result = lookupPhraseChunk(chunk, bundle, sentence);
      const next: ActiveWordLookup = {
        id: selectionId,
        scopeKey,
        selectionTone,
        result,
        sentence,
        turkishSentence,
        wordIndex: chunk.wordIndices[0],
        isHighlighted,
        contextItem,
        chunk,
        sourceDirection: "en-to-tr",
        anchorRect: {
          top: rect.top,
          bottom: rect.bottom,
          left: rect.left,
          width: rect.width,
        },
        accent,
        rate,
      };
      activeRef.current = next;
      setActive(next);
    },
    [bundle, markLookupUsed]
  );

  const openReverseLookup = useCallback(
    ({
      target,
      scopeKey,
      readingMode,
      sentence,
      turkishSentence,
      contextItem,
      anchorEl,
      accent,
      rate,
    }: {
      target: BidirectionalEnglishTarget;
      scopeKey: string;
      readingMode: SentenceReadingMode;
      sentence: string;
      turkishSentence?: string;
      contextItem?: LexiconItem;
      anchorEl: HTMLElement;
      accent: "en-US" | "en-GB";
      rate: 0.75 | 1;
    }) => {
      markLookupUsed();

      const selectionId = buildEnglishSelectionId(
        scopeKey,
        target.tokenIndex,
        target.surface,
        target.chunk?.id
      );
      const selectionTone: TurkishAlignmentTone =
        readingMode === "color-sync" ? target.tone : "default";

      const current = activeRef.current;
      if (current && current.id === selectionId && !current.parentPhrase) {
        activeRef.current = null;
        setActive(null);
        return;
      }

      const rect = anchorEl.getBoundingClientRect();
      const sentenceEl = anchorEl.closest("p");
      const sentenceBottom = sentenceEl
        ? sentenceEl.getBoundingClientRect().bottom
        : rect.bottom;
      const effectiveBottom =
        sentenceBottom > rect.bottom && sentenceBottom - rect.bottom <= 72
          ? sentenceBottom
          : rect.bottom;
      const next: ActiveWordLookup = {
        id: selectionId,
        scopeKey,
        selectionTone,
        result: target.lookupResult,
        sentence,
        turkishSentence,
        wordIndex: target.enWordIndices[0],
        isHighlighted: target.isHighlighted,
        contextItem,
        chunk: target.chunk,
        sourceDirection: "tr-to-en",
        matchedTurkishWordIndices: target.matchedTurkishWordIndices,
        matchedTurkishPhrase: target.matchedTurkishPhrase,
        preferBelow: true,
        anchorRect: {
          top: rect.top,
          bottom: effectiveBottom,
          left: rect.left,
          width: rect.width,
        },
        accent,
        rate,
      };
      activeRef.current = next;
      setActive(next);
    },
    [markLookupUsed]
  );

  const openRangeLookup = useCallback(
    ({
      scopeKey,
      direction,
      englishSentence,
      turkishSentence,
      startWordIndex,
      endWordIndex,
      targetWord,
      contextItem,
      anchorEl,
      accent,
      rate,
      autoSpeak = true,
    }: {
      scopeKey: string;
      direction: "en-to-tr" | "tr-to-en";
      englishSentence: string;
      turkishSentence?: string;
      startWordIndex: number;
      endWordIndex: number;
      targetWord?: string;
      contextItem?: LexiconItem;
      anchorEl: HTMLElement;
      accent: "en-US" | "en-GB";
      rate: 0.75 | 1;
      autoSpeak?: boolean;
    }) => {
      markLookupUsed();

      const rangeResult =
        direction === "tr-to-en" && turkishSentence
          ? translateTurkishRange({
              englishSentence,
              turkishSentence,
              startTrWordIndex: startWordIndex,
              endTrWordIndex: endWordIndex,
              bundle,
              targetWord,
              contextItem,
            })
          : translateEnglishRange({
              englishSentence,
              turkishSentence,
              startWordIndex,
              endWordIndex,
              bundle,
              targetWord,
              contextItem,
            });

      const rect = anchorEl.getBoundingClientRect();
      const sentenceEl = anchorEl.closest("p");
      const sentenceBottom = sentenceEl
        ? sentenceEl.getBoundingClientRect().bottom
        : rect.bottom;
      const effectiveBottom =
        direction === "tr-to-en" &&
        sentenceBottom > rect.bottom &&
        sentenceBottom - rect.bottom <= 72
          ? sentenceBottom
          : rect.bottom;

      const headword =
        direction === "tr-to-en"
          ? rangeResult.enText || rangeResult.trText
          : rangeResult.enText;
      const meaning =
        direction === "tr-to-en"
          ? rangeResult.found
            ? rangeResult.trText
            : "Bu aralığın cümlede ayrı bir İngilizce karşılığı yok."
          : rangeResult.trText;

      const lookupResult: WordLookupResult = {
        surface: headword,
        lemma: headword.toLowerCase(),
        found: direction === "tr-to-en" ? rangeResult.found : true,
        tr: meaning,
        isInflected: false,
        isPhrase: true,
        speakText: rangeResult.speakText,
        alternatives: [],
      };

      const selectionId = `${scopeKey}-range-${direction}-${startWordIndex}-${endWordIndex}`;
      const next: ActiveWordLookup = {
        id: selectionId,
        scopeKey,
        selectionTone: "target",
        result: lookupResult,
        sentence: englishSentence,
        wordIndex: rangeResult.enWordIndices[0],
        contextItem,
        sourceDirection: direction,
        isRangeSelection: true,
        selectedEnglishWordIndices: rangeResult.enWordIndices,
        matchedTurkishWordIndices: rangeResult.trWordIndices,
        matchedTurkishPhrase: rangeResult.trText,
        preferBelow: direction === "tr-to-en",
        anchorRect: {
          top: rect.top,
          bottom: effectiveBottom,
          left: rect.left,
          width: rect.width,
        },
        accent,
        rate,
      };
      activeRef.current = next;
      setActive(next);

      if (autoSpeak && rangeResult.speakText) {
        unlockAudioPlayback();
        speakText(rangeResult.speakText, { accent, rate });
      }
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
          wordIndex,
          matchedTurkishWordIndices: undefined,
          parentPhrase: {
            result: prev.result,
            chunk: prev.chunk,
            matchedTurkishWordIndices: prev.matchedTurkishWordIndices,
            matchedTurkishPhrase: prev.matchedTurkishPhrase,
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
        wordIndex: prev.parentPhrase.chunk.wordIndices[0],
        result: prev.parentPhrase.result,
        chunk: prev.parentPhrase.chunk,
        matchedTurkishWordIndices: prev.parentPhrase.matchedTurkishWordIndices,
        matchedTurkishPhrase: prev.parentPhrase.matchedTurkishPhrase,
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
      if (
        target.closest('[data-word-token="true"]') ||
        target.closest('[data-tr-word-token="true"]')
      ) {
        return;
      }
      closeLookup();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        closeLookup();
      }
    };

    const handleScroll = (event: Event) => {
      if (Date.now() - openedAt < 220) return;
      const target = event.target as Node | null;
      if (target && popoverRef.current?.contains(target)) return;
      closeLookup();
    };

    const initialViewport = {
      width: window.innerWidth,
      height: window.innerHeight,
    };

    const handleResize = () => {
      if (
        shouldCloseOnViewportResize(initialViewport, {
          width: window.innerWidth,
          height: window.innerHeight,
        })
      ) {
        closeLookup();
      }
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
  }, [active, closeLookup]);

  const activeSelection = useMemo<ActiveWordSelection | null>(() => {
    if (!active) return null;
    return {
      scopeKey: active.scopeKey,
      tokenId: active.id,
      tone: active.selectionTone,
      result: active.result,
      sentence: active.sentence,
      wordIndex: active.wordIndex,
      isHighlighted: active.isHighlighted,
      contextItem: active.contextItem,
      chunk: active.parentPhrase ? undefined : active.chunk,
      sourceDirection: active.sourceDirection,
      isRangeSelection: active.isRangeSelection,
      selectedEnglishWordIndices: active.selectedEnglishWordIndices,
      matchedTurkishWordIndices: active.parentPhrase
        ? undefined
        : active.matchedTurkishWordIndices,
      matchedTurkishPhrase: active.parentPhrase
        ? undefined
        : active.matchedTurkishPhrase,
    };
  }, [active]);

  const actionsValue = useMemo<WordLookupActionsValue>(
    () => ({
      bundle,
      hasUsedLookup,
      hapticsEnabled,
      openLookup,
      openChunkLookup,
      openReverseLookup,
      openRangeLookup,
      setRangeSelecting,
      closeLookup,
      isLookupOpen,
      registerCardNavigator,
    }),
    [
      bundle,
      closeLookup,
      hapticsEnabled,
      hasUsedLookup,
      isLookupOpen,
      openChunkLookup,
      openLookup,
      openRangeLookup,
      openReverseLookup,
      registerCardNavigator,
    ]
  );

  const selectionValue = useMemo<WordLookupSelectionValue>(
    () => ({
      activeTokenId: active?.id ?? null,
      activeSelection,
    }),
    [active?.id, activeSelection]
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
    const width = Math.min(
      isPhraseCard ? 376 : active.isRangeSelection ? 356 : 336,
      vw - margin * 2
    );
    const anchorCenter = active.anchorRect.left + active.anchorRect.width / 2;
    const left = Math.max(
      margin,
      Math.min(vw - width - margin, anchorCenter - width / 2)
    );
    const arrowLeft = Math.max(22, Math.min(width - 22, anchorCenter - left));
    const spaceAbove = active.anchorRect.top - margin - 10;
    const spaceBelow = vh - active.anchorRect.bottom - margin - 10;
    const neededHeight = isPhraseCard ? 320 : 210;
    // Türkçe kelimeden açıldığında yukarıdaki aydınlanan İngilizce cümleyi örtmemek için alta açmayı tercih et
    const placeAbove = active.preferBelow
      ? spaceBelow < 170 && spaceAbove > spaceBelow
      : spaceAbove >= neededHeight || spaceAbove >= spaceBelow;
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
    if (!active || active.isRangeSelection) return "";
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
    if (!active || active.isRangeSelection || active.result.isPhrase) return null;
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

  const resolvedLexiconCard = useMemo(() => {
    if (!active || active.isRangeSelection || !bundle || navigatorVersion < 0) {
      return null;
    }
    if (navigatorStackRef.current.length === 0) return null;
    return resolveLexiconCardForLookup(
      active.result,
      bundle,
      active.contextItem?.id
    );
  }, [active, bundle, navigatorVersion]);

  const weakEligibility = useMemo(() => {
    if (!active || !onAddWeakWord) return null;
    return evaluateLookupWeakEligibility({
      result: active.result,
      bundle,
      contextItem: active.contextItem,
      sentence: active.sentence,
      turkishSentence: active.turkishSentence,
      wordIndex: active.wordIndex,
      isRangeSelection: active.isRangeSelection,
    });
  }, [active, bundle, onAddWeakWord]);

  const isWeakMarked = Boolean(
    weakEligibility?.eligible &&
      progress?.[weakEligibility.targetId]?.status === "bilmiyorum"
  );

  const handleToggleWeakWord = useCallback(() => {
    if (!weakEligibility?.eligible) return;
    if (isWeakMarked) {
      triggerHaptic("tap", hapticsEnabled);
      onRemoveWeakWord?.(weakEligibility.targetId);
      return;
    }
    triggerHaptic("unknown", hapticsEnabled);
    if (weakEligibility.kind === "lexicon") {
      onAddWeakWord?.({ kind: "lexicon", id: weakEligibility.targetId });
    } else {
      onAddWeakWord?.({
        kind: "custom",
        customWord: weakEligibility.customWord,
      });
    }
  }, [
    hapticsEnabled,
    isWeakMarked,
    onAddWeakWord,
    onRemoveWeakWord,
    weakEligibility,
  ]);

  const handleOpenResolvedCard = useCallback(() => {
    if (!resolvedLexiconCard) return;
    const nav =
      navigatorStackRef.current[navigatorStackRef.current.length - 1];
    if (!nav) return;
    closeLookup();
    nav(resolvedLexiconCard, "lookup");
  }, [closeLookup, resolvedLexiconCard]);

  const popoverNode =
    typeof document !== "undefined"
      ? createPortal(
          <AnimatePresence>
            {active && layout ? (
              <m.div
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
                data-is-range={active.isRangeSelection ? "true" : "false"}
                initial={
                  layout.isMobileSheet
                    ? { opacity: 0, y: 28, scale: 0.985 }
                    : {
                        opacity: 0,
                        scale: 0.94,
                        y: layout.placeAbove ? 6 : -6,
                      }
                }
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={
                  layout.isMobileSheet
                    ? { opacity: 0, y: 24, scale: 0.985 }
                    : {
                        opacity: 0,
                        scale: 0.96,
                        y: layout.placeAbove ? 4 : -4,
                      }
                }
                transition={
                  layout.isMobileSheet ? SPRING_SHEET : SPRING_POPOVER
                }
                drag={layout.isMobileSheet ? "y" : false}
                dragControls={sheetDragControls}
                dragListener={false}
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0.04, bottom: 0.45 }}
                onDragEnd={
                  layout.isMobileSheet ? handleMobileDockDragEnd : undefined
                }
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
                  "glass-sheet z-[70] flex flex-col rounded-[24px] px-4 py-3.5 text-popover-foreground"
                )}
              >
                {/* Masaüstü yüzen kart ok işareti / Mobil sürükleyerek kapatma tutamacı */}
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
                    data-testid="word-lookup-drag-handle"
                    onPointerDown={(event) => {
                      event.stopPropagation();
                      sheetDragControls.start(event);
                    }}
                    className="-mx-4 -mt-3.5 mb-1 shrink-0 cursor-grab px-4 pt-3 pb-2 touch-none active:cursor-grabbing"
                  >
                    <div
                      aria-hidden="true"
                      className="mx-auto h-1.5 w-10 rounded-full bg-foreground/22"
                    />
                  </div>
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
                    {active.sourceDirection === "tr-to-en" &&
                    active.matchedTurkishPhrase &&
                    !active.parentPhrase &&
                    !active.isRangeSelection ? (
                      <p
                        data-testid="word-lookup-reverse-bridge"
                        className="mb-1 flex items-center gap-1.5 text-[11.5px] leading-none text-muted-foreground"
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "h-1.5 w-1.5 shrink-0 rounded-full",
                            SELECTION_TONE_DOT_CLASS[active.selectionTone]
                          )}
                        />
                        <span className="truncate font-medium text-foreground/75">
                          {active.matchedTurkishPhrase}
                        </span>
                        <span aria-hidden="true" className="opacity-55">
                          →
                        </span>
                      </p>
                    ) : null}
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <p
                        data-testid="word-lookup-headword"
                        className="break-words text-[16.5px] font-semibold leading-snug tracking-tight text-foreground"
                      >
                        {active.result.surface}
                      </p>
                      {!active.isRangeSelection &&
                      active.result.isInflected &&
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
                    {speakTarget.trim().length > 0 ? (
                      <SpeakButton
                        text={speakTarget}
                        accent={active.accent}
                        rate={active.rate}
                        partOfSpeech={active.result.pos}
                        size="sm"
                        testId="word-lookup-speak"
                        ariaLabel={`${speakTarget} telaffuzunu dinle`}
                        title="Dinle"
                        className="h-11 w-11 min-h-[44px] min-w-[44px]"
                      />
                    ) : null}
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
                    <m.div
                      key={`${active.id}-${active.parentPhrase ? `detail-${active.result.surface}` : "main"}`}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -3 }}
                      transition={{ duration: 0.14, ease: "easeOut" }}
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
                                      partOfSpeech={comp.pos}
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
                    </m.div>
                  </AnimatePresence>
                </div>

                {/* Alt eylemler: Bilmediklerime ekle + sözlük içi kart köprüsü */}
                {weakEligibility?.eligible || resolvedLexiconCard ? (
                  <div className="mt-2.5 flex shrink-0 flex-col gap-1.5 border-t border-border/60 pt-2">
                    {weakEligibility?.eligible ? (
                      <button
                        type="button"
                        data-testid="word-lookup-toggle-weak"
                        data-weak-active={isWeakMarked ? "true" : "false"}
                        data-weak-kind={weakEligibility.kind}
                        data-weak-word={weakEligibility.headword}
                        aria-pressed={isWeakMarked}
                        onClick={handleToggleWeakWord}
                        className={cn(
                          "group flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-left text-[12.5px] font-medium transition-colors active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                          isWeakMarked
                            ? "border-rose-500/45 bg-rose-500/[0.14] text-rose-800 hover:bg-rose-500/[0.2] dark:border-rose-400/45 dark:bg-rose-400/[0.16] dark:text-rose-200 dark:hover:bg-rose-400/[0.22]"
                            : "border-rose-500/28 bg-rose-500/[0.06] text-rose-700 hover:border-rose-500/48 hover:bg-rose-500/[0.12] dark:border-rose-400/28 dark:bg-rose-400/[0.08] dark:text-rose-300 dark:hover:bg-rose-400/[0.15]"
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-1.5">
                          {isWeakMarked ? (
                            <Check
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <BookmarkPlus
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span className="truncate">
                            {isWeakMarked
                              ? "Bilmediklerimde"
                              : "Bilmediklerime ekle"}
                          </span>
                        </span>
                        {isWeakMarked ? (
                          <span className="shrink-0 font-mono text-[10.5px] opacity-75">
                            Kaldır
                          </span>
                        ) : null}
                      </button>
                    ) : null}

                    {resolvedLexiconCard ? (
                      <button
                        type="button"
                        data-testid="word-lookup-open-card"
                        data-target-word={resolvedLexiconCard.w}
                        onClick={handleOpenResolvedCard}
                        className="group flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/[0.08] px-3 py-1.5 text-left text-[12.5px] font-medium text-amber-900 transition-colors hover:border-amber-500/50 hover:bg-amber-500/[0.14] active:scale-[0.99] dark:border-amber-400/30 dark:bg-amber-400/[0.1] dark:text-amber-200 dark:hover:bg-amber-400/[0.18] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        <span className="flex min-w-0 items-baseline gap-1.5">
                          <span className="truncate font-semibold">
                            {resolvedLexiconCard.w}
                          </span>
                          <span className="shrink-0 opacity-80">kartına git</span>
                        </span>
                        <span className="flex shrink-0 items-center gap-1 font-mono text-[10.5px] opacity-80">
                          <span>{resolvedLexiconCard.t}</span>
                          <ArrowUpRight
                            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                            aria-hidden="true"
                          />
                        </span>
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </m.div>
            ) : null}
          </AnimatePresence>,
          document.body
        )
      : null;

  return (
    <WordLookupActionsContext.Provider value={actionsValue}>
      <WordLookupRangeLockContext.Provider value={isRangeSelecting}>
        <WordLookupSelectionContext.Provider value={selectionValue}>
          {children}
          {popoverNode}
        </WordLookupSelectionContext.Provider>
      </WordLookupRangeLockContext.Provider>
    </WordLookupActionsContext.Provider>
  );
}

const IMPORTANT_WORD_TONE_CLASS: Record<ImportantWordTone, string> = {
  0: "text-sky-700 dark:text-sky-300/95",
  1: "text-emerald-700 dark:text-emerald-300/95",
  2: "text-violet-700 dark:text-violet-300/95",
  3: "text-rose-700 dark:text-rose-300/95",
};

/**
 * Seçilen İngilizce kelime/kalıp ile altındaki Türkçe karşılığının birebir aynı
 * renk kutusunda aydınlanması için paylaşımlı seçim vurgusu sınıfları.
 */
const SELECTION_TONE_CLASS: Record<TurkishAlignmentTone, string> = {
  0: "bg-sky-500/22 text-sky-950 no-underline ring-1 ring-sky-500/55 dark:bg-sky-400/24 dark:text-sky-100 dark:ring-sky-400/65",
  1: "bg-emerald-500/22 text-emerald-950 no-underline ring-1 ring-emerald-500/55 dark:bg-emerald-400/24 dark:text-emerald-100 dark:ring-emerald-400/65",
  2: "bg-violet-500/22 text-violet-950 no-underline ring-1 ring-violet-500/55 dark:bg-violet-400/24 dark:text-violet-100 dark:ring-violet-400/65",
  3: "bg-rose-500/22 text-rose-950 no-underline ring-1 ring-rose-500/55 dark:bg-rose-400/24 dark:text-rose-100 dark:ring-rose-400/65",
  target:
    "bg-amber-500/24 text-amber-950 no-underline ring-1 ring-amber-500/55 dark:bg-amber-400/26 dark:text-amber-100 dark:ring-amber-400/65",
  default:
    "bg-amber-500/24 text-amber-950 no-underline ring-1 ring-amber-500/55 dark:bg-amber-400/26 dark:text-amber-100 dark:ring-amber-400/65",
};

const SELECTION_TONE_DOT_CLASS: Record<TurkishAlignmentTone, string> = {
  0: "bg-sky-500 dark:bg-sky-400",
  1: "bg-emerald-500 dark:bg-emerald-400",
  2: "bg-violet-500 dark:bg-violet-400",
  3: "bg-rose-500 dark:bg-rose-400",
  target: "bg-amber-500 dark:bg-amber-400",
  default: "bg-amber-500 dark:bg-amber-400",
};

const ACTIVE_SPOKEN_WORD_CLASS: Record<SpeakSpeedMode, string> = {
  normal:
    "bg-amber-500/26 text-amber-950 no-underline ring-1 ring-amber-500/60 shadow-[0_0_12px_rgba(245,184,0,0.22)] dark:bg-amber-400/28 dark:text-amber-50 dark:ring-amber-400/70",
  slow: "bg-sky-500/24 text-sky-950 no-underline ring-1 ring-sky-500/60 shadow-[0_0_12px_rgba(56,189,248,0.22)] dark:bg-sky-400/28 dark:text-sky-50 dark:ring-sky-400/70",
};

export interface InteractiveSentenceProps {
  sentence: string;
  /** Karşılık gelen Türkçe çeviri cümlesi (serbest aralık seçiminde bağlamsal çeviri için) */
  turkishSentence?: string;
  targetWord?: string;
  contextItem?: LexiconItem;
  accent: "en-US" | "en-GB";
  rate: 0.75 | 1;
  scopeKey: string;
  /** Cümle okuma rehberi modu: önemli kelime renklendirmesi + canlı ses takibi */
  readingMode?: SentenceReadingMode;
  /** Aktif seslendirilen küresel kelime indeksi (seslendirme yoksa null) */
  activeWordIndex?: number | null;
  /** Mini diyaloglarda satır başlangıç kelime ofseti (varsayılan 0) */
  wordIndexOffset?: number;
  /** Normal (amber) veya yavaş 0.68× (gök mavisi) canlı takip vurgusu */
  readingSpeedMode?: SpeakSpeedMode;
}

/**
 * Cümleyi hedef ifade vurgusunu koruyarak hem tekil kelimelere hem de çok kelimeli
 * kalıp/deyim/phrasal verb bloklarına ayırır. Kalıp içindeki herhangi bir kelimeye
 * dokunulduğunda tüm parçalar birlikte seçilir ve alt kısımda parça parça kırılım açılır.
 * Ayrıca önemli kelimeleri sakin 4 tonlu renk kodlarıyla ayırır, sesli okuma
 * sırasında bulunulan kelimeyi canlı olarak aydınlatır ve sürükleyerek serbest
 * kelime aralığı seçimini (mobilde basılı tut-kaydır, masaüstünde sürükle) destekler.
 */
export const InteractiveSentence = memo(function InteractiveSentence({
  sentence,
  turkishSentence,
  targetWord,
  contextItem,
  accent,
  rate,
  scopeKey,
  readingMode = "color-sync",
  activeWordIndex = null,
  wordIndexOffset = 0,
  readingSpeedMode = "normal",
}: InteractiveSentenceProps) {
  const lookup = useWordLookup();
  const selection = useWordLookupSelection();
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
  const showColorGuide = readingMode === "color-sync";
  const effectiveActiveWordIndex =
    readingMode === "off" ? null : activeWordIndex;

  const wordTones = useMemo(
    () => assignImportantWordTones(tokens, chunks),
    [tokens, chunks]
  );

  const handleCommitRange = useCallback(
    (startWordIndex: number, endWordIndex: number, anchorEl: HTMLElement) => {
      lookup?.openRangeLookup({
        scopeKey,
        direction: "en-to-tr",
        englishSentence: sentence,
        turkishSentence,
        startWordIndex,
        endWordIndex,
        targetWord,
        contextItem,
        anchorEl,
        accent,
        rate,
        autoSpeak: true,
      });
    },
    [
      accent,
      contextItem,
      lookup,
      rate,
      scopeKey,
      sentence,
      targetWord,
      turkishSentence,
    ]
  );

  const {
    liveRange,
    isRangeLocked,
    handleTokenPointerDown,
    handleSurfacePointerDown,
    shouldSuppressClick,
  } = useSentenceRangeDrag({
    scopeKey,
    tokenAttr: "data-en-word-index",
    enabled: Boolean(lookup),
    hapticsEnabled: lookup?.hapticsEnabled ?? true,
    onLockChange: lookup?.setRangeSelecting,
    onCommitRange: handleCommitRange,
  });

  // Canlı sürükleme veya onaylanmış aralık seçimi (EN→TR veya TR→EN) için aktif İngilizce kelime aralığı
  const activeRangeInfo = useMemo<{
    set: Set<number>;
    min: number;
    max: number;
  } | null>(() => {
    if (liveRange) {
      const set = new Set<number>();
      for (let w = liveRange.start; w <= liveRange.end; w += 1) {
        set.add(w);
      }
      return { set, min: liveRange.start, max: liveRange.end };
    }
    const sel = selection?.activeSelection;
    if (
      sel &&
      sel.scopeKey === scopeKey &&
      sel.selectedEnglishWordIndices &&
      sel.selectedEnglishWordIndices.length > 0
    ) {
      const set = new Set<number>(sel.selectedEnglishWordIndices);
      let min = Number.POSITIVE_INFINITY;
      let max = Number.NEGATIVE_INFINITY;
      for (const idx of set) {
        if (idx < min) min = idx;
        if (idx > max) max = idx;
      }
      return { set, min, max };
    }
    return null;
  }, [liveRange, scopeKey, selection?.activeSelection]);

  const isNonWordBridgedInRange = (tokenIndex: number): boolean => {
    if (!activeRangeInfo) return false;
    let prevWordIdx = -1;
    for (let back = tokenIndex - 1; back >= 0; back -= 1) {
      if (tokens[back].isWord) {
        prevWordIdx = tokens[back].wordIndex;
        break;
      }
    }
    let nextWordIdx = -1;
    for (let fwd = tokenIndex + 1; fwd < tokens.length; fwd += 1) {
      if (tokens[fwd].isWord) {
        nextWordIdx = tokens[fwd].wordIndex;
        break;
      }
    }
    return (
      prevWordIdx >= 0 &&
      nextWordIdx >= 0 &&
      activeRangeInfo.set.has(prevWordIdx) &&
      activeRangeInfo.set.has(nextWordIdx)
    );
  };

  const getRangeEdgeClass = (wordIndex: number): string => {
    if (!activeRangeInfo || !activeRangeInfo.set.has(wordIndex)) return "";
    const isStart = !activeRangeInfo.set.has(wordIndex - 1);
    const isEnd = !activeRangeInfo.set.has(wordIndex + 1);
    return cn(
      "bg-amber-500/24 text-amber-950 no-underline py-[1px] dark:bg-amber-400/26 dark:text-amber-100",
      isStart && isEnd && "rounded-[6px] px-[3px] -mx-[1px] ring-1 ring-amber-500/55 dark:ring-amber-400/65",
      isStart && !isEnd && "rounded-l-[6px] rounded-r-none pl-[3px] -ml-[2px] pr-[1px] mr-0",
      !isStart && isEnd && "rounded-r-[6px] rounded-l-none pr-[3px] -mr-[2px] pl-[1px] ml-0",
      !isStart && !isEnd && "rounded-none px-[1px] mx-0"
    );
  };

  // Bitişik aralık seçimlerini veya aynı çok kelimeli kalıba ait ardışık tokenları kesintisiz sarmalayıcıda grupla
  type RenderSegment =
    | { kind: "rangeGroup"; tokenIndices: number[] }
    | { kind: "single"; tokenIndex: number }
    | { kind: "contiguousChunk"; chunk: SentenceChunkSpan; tokenIndices: number[] };

  const segments = useMemo<RenderSegment[]>(() => {
    const out: RenderSegment[] = [];
    let i = 0;
    while (i < tokens.length) {
      const tok = tokens[i];
      if (activeRangeInfo && tok.isWord && activeRangeInfo.set.has(tok.wordIndex)) {
        const groupIndices: number[] = [i];
        let j = i + 1;
        while (j < tokens.length) {
          const cur = tokens[j];
          if (cur.isWord) {
            if (activeRangeInfo.set.has(cur.wordIndex)) {
              groupIndices.push(j);
              j += 1;
              continue;
            }
            break;
          }
          // Ara boşluk/noktalama işaretlerini yalnızca sonraki kelime de aralığın içindeyse bloğa dahil et
          let nextWordTokIdx = -1;
          for (let k = j + 1; k < tokens.length; k += 1) {
            if (tokens[k].isWord) {
              nextWordTokIdx = k;
              break;
            }
          }
          if (
            nextWordTokIdx !== -1 &&
            activeRangeInfo.set.has(tokens[nextWordTokIdx].wordIndex)
          ) {
            for (let k = j; k <= nextWordTokIdx; k += 1) {
              groupIndices.push(k);
            }
            j = nextWordTokIdx + 1;
          } else {
            break;
          }
        }
        out.push({ kind: "rangeGroup", tokenIndices: groupIndices });
        i = j;
        continue;
      }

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
            nextTok.chunkId === chunk.id &&
            !(activeRangeInfo && activeRangeInfo.set.has(nextTok.wordIndex))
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
  }, [activeRangeInfo, tokens, chunks]);

  const getWordToneClass = (wordIndex: number, isHighlighted: boolean): string => {
    if (!showColorGuide) {
      return isHighlighted ? "font-semibold text-foreground" : "";
    }
    const assigned = wordTones.get(wordIndex);
    if (!assigned || isHighlighted || assigned.role === "target") {
      return isHighlighted
        ? "font-semibold text-amber-800 dark:text-amber-300"
        : "";
    }
    if (assigned.role === "important" && assigned.tone !== undefined) {
      return IMPORTANT_WORD_TONE_CLASS[assigned.tone];
    }
    return "text-foreground/62";
  };

  const resolveSelectionTone = (
    wordIndex: number,
    isHighlighted: boolean
  ): TurkishAlignmentTone => {
    if (!showColorGuide) return "default";
    const assigned = wordTones.get(wordIndex);
    if (isHighlighted || assigned?.role === "target") return "target";
    if (assigned?.role === "important" && assigned.tone !== undefined) {
      return assigned.tone;
    }
    return "default";
  };

  return (
    <span
      data-range-surface="true"
      onPointerDown={handleSurfacePointerDown}
      className={cn(isRangeLocked && "select-none touch-none")}
    >
      {segments.map((seg, segIdx) => {
        if (seg.kind === "rangeGroup") {
          return (
            <mark
              key={`${scopeKey}-en-rng-${segIdx}`}
              data-en-range-mark="true"
              data-range-live={liveRange ? "true" : undefined}
              data-selection-tone="target"
              className={cn(
                "inline rounded-[6px] px-[3px] -mx-[1px] py-[0.5px] font-medium no-underline transition-[background-color,color,box-shadow] duration-150 [box-decoration-break:clone]",
                SELECTION_TONE_CLASS.target,
                liveRange &&
                  "ring-[1.5px] ring-amber-500/80 shadow-[0_0_0_2px_rgba(245,158,11,0.16)] dark:ring-amber-400/85"
              )}
            >
              {seg.tokenIndices.map((ti) => {
                const token = tokens[ti];
                if (!token.isWord) {
                  return <span key={`${scopeKey}-rs-${ti}`}>{token.text}</span>;
                }
                const chunk = token.chunkId ? chunks.get(token.chunkId) : undefined;
                const selectionId = buildEnglishSelectionId(
                  scopeKey,
                  ti,
                  token.text,
                  chunk?.id
                );
                const selectionTone = resolveSelectionTone(
                  token.wordIndex,
                  token.isHighlighted
                );
                return (
                  <button
                    key={`${scopeKey}-rw-${ti}-${token.text.toLowerCase()}`}
                    type="button"
                    data-word-token="true"
                    data-en-word-index={token.wordIndex}
                    data-range-scope={scopeKey}
                    data-range-selected="true"
                    data-word-selected="true"
                    data-selection-tone="target"
                    aria-label={`${token.text} kelimesinin anlamını gör`}
                    onPointerDown={(event) =>
                      handleTokenPointerDown(token.wordIndex, event)
                    }
                    onContextMenu={(event) => {
                      if (isRangeLocked || liveRange) event.preventDefault();
                    }}
                    onClick={(event) => {
                      event.stopPropagation();
                      if (shouldSuppressClick()) return;
                      if (chunk) {
                        lookup?.openChunkLookup({
                          selectionId,
                          scopeKey,
                          selectionTone,
                          chunk,
                          sentence,
                          turkishSentence,
                          isHighlighted: token.isHighlighted,
                          contextItem,
                          anchorEl: event.currentTarget,
                          accent,
                          rate,
                        });
                      } else {
                        lookup?.openLookup({
                          tokenId: selectionId,
                          scopeKey,
                          selectionTone,
                          word: token.text,
                          sentence,
                          turkishSentence,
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
                      "inline cursor-pointer select-none [-webkit-touch-callout:none] rounded-[4px] bg-transparent align-baseline text-inherit [font:inherit] no-underline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                      isRangeLocked ? "touch-none" : "touch-pan-y"
                    )}
                  >
                    {token.text}
                  </button>
                );
              })}
            </mark>
          );
        }

        if (seg.kind === "contiguousChunk") {
          const { chunk, tokenIndices } = seg;
          const selectionId = `${scopeKey}-${chunk.id}`;
          const isSelected =
            !activeRangeInfo && selection?.activeTokenId === selectionId;
          const isChunkHovered =
            !activeRangeInfo && hoveredChunkId === chunk.id && !isSelected;
          const isTargetChunk = tokenIndices.some((ti) => tokens[ti].isHighlighted);
          const firstWordToken = tokenIndices
            .map((ti) => tokens[ti])
            .find((t) => t.isWord);
          const chunkToneInfo = firstWordToken
            ? wordTones.get(firstWordToken.wordIndex)
            : undefined;
          const chunkSelectionTone: TurkishAlignmentTone = firstWordToken
            ? resolveSelectionTone(firstWordToken.wordIndex, isTargetChunk)
            : isTargetChunk
              ? "target"
              : "default";
          const chunkColorClass =
            showColorGuide && !isTargetChunk && chunkToneInfo?.tone !== undefined
              ? IMPORTANT_WORD_TONE_CLASS[chunkToneInfo.tone]
              : undefined;

          return (
            <span
              key={`${scopeKey}-grp-${segIdx}-${chunk.id}`}
              data-selection-tone={
                isSelected ? String(chunkSelectionTone) : undefined
              }
              onMouseEnter={() => {
                if (!liveRange) setHoveredChunkId(chunk.id);
              }}
              onMouseLeave={() =>
                setHoveredChunkId((prev) => (prev === chunk.id ? null : prev))
              }
              className={cn(
                "inline rounded-[6px] px-[3px] -mx-[3px] py-[0.5px] transition-colors duration-150 [box-decoration-break:clone]",
                isTargetChunk
                  ? showColorGuide
                    ? "font-semibold text-amber-800 dark:text-amber-300 underline decoration-amber-500/65 decoration-[1.5px] underline-offset-[4px]"
                    : "font-semibold text-foreground underline decoration-amber-500/55 decoration-[1.5px] underline-offset-[4px]"
                  : cn(
                      chunkColorClass,
                      "underline decoration-dotted decoration-foreground/30 decoration-[1.25px] underline-offset-[4px]"
                    ),
                !isSelected && isChunkHovered && "bg-amber-500/14 text-foreground",
                isSelected && SELECTION_TONE_CLASS[chunkSelectionTone]
              )}
            >
              {tokenIndices.map((ti) => {
                const token = tokens[ti];
                if (!token.isWord) {
                  const bridged = isNonWordBridgedInRange(ti);
                  return (
                    <span
                      key={`${scopeKey}-t-${ti}`}
                      className={cn(
                        bridged &&
                          "bg-amber-500/24 py-[1px] dark:bg-amber-400/26"
                      )}
                    >
                      {token.text}
                    </span>
                  );
                }
                const globalWordIndex = wordIndexOffset + token.wordIndex;
                const readingState = resolveWordReadingState(
                  globalWordIndex,
                  effectiveActiveWordIndex
                );
                const toneInfo = wordTones.get(token.wordIndex);
                const isWordInRange = Boolean(
                  activeRangeInfo?.set.has(token.wordIndex)
                );
                return (
                  <button
                    key={`${scopeKey}-w-${ti}-${token.text.toLowerCase()}`}
                    type="button"
                    data-word-token="true"
                    data-en-word-index={token.wordIndex}
                    data-range-scope={scopeKey}
                    data-range-selected={isWordInRange ? "true" : undefined}
                    data-chunk-id={chunk.id}
                    data-chunk-canonical={chunk.canonical}
                    data-phrase-selected={isSelected ? "true" : undefined}
                    data-word-selected={
                      isSelected || isWordInRange ? "true" : undefined
                    }
                    data-selection-tone={
                      isWordInRange
                        ? "target"
                        : isSelected
                          ? String(chunkSelectionTone)
                          : undefined
                    }
                    data-reading-state={readingState}
                    data-word-role={toneInfo?.role}
                    data-word-tone={
                      showColorGuide && toneInfo?.tone !== undefined
                        ? String(toneInfo.tone)
                        : undefined
                    }
                    aria-label={`${chunk.surface} kalıbının anlamını gör`}
                    onPointerDown={(event) =>
                      handleTokenPointerDown(token.wordIndex, event)
                    }
                    onContextMenu={(event) => {
                      if (isRangeLocked || liveRange) event.preventDefault();
                    }}
                    onClick={(event) => {
                      event.stopPropagation();
                      if (shouldSuppressClick()) return;
                      lookup?.openChunkLookup({
                        selectionId,
                        scopeKey,
                        selectionTone: chunkSelectionTone,
                        chunk,
                        sentence,
                        turkishSentence,
                        isHighlighted: isTargetChunk,
                        contextItem,
                        anchorEl:
                          (event.currentTarget.parentElement as HTMLElement) ??
                          event.currentTarget,
                        accent,
                        rate,
                      });
                    }}
                    className={cn(
                      "inline cursor-pointer select-none [-webkit-touch-callout:none] rounded-[5px] bg-transparent px-[1.5px] -mx-[1.5px] align-baseline text-inherit [font:inherit] [text-decoration:inherit] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                      effectiveActiveWordIndex === null &&
                        "transition-[background-color,color,opacity,box-shadow] duration-150",
                      isRangeLocked ? "touch-none" : "touch-pan-y",
                      !isSelected &&
                        !isWordInRange &&
                        readingState === "active" &&
                        ACTIVE_SPOKEN_WORD_CLASS[readingSpeedMode],
                      !isSelected &&
                        !isWordInRange &&
                        readingState === "spoken" &&
                        "opacity-48",
                      isWordInRange && getRangeEdgeClass(token.wordIndex)
                    )}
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
          // Okunan kelimenin arkasındaki noktalama/boşlukları da aynı yumuşaklıkla geride bırak
          let prevWordGlobalIdx = -1;
          for (let back = idx - 1; back >= 0; back -= 1) {
            if (tokens[back].isWord) {
              prevWordGlobalIdx = wordIndexOffset + tokens[back].wordIndex;
              break;
            }
          }
          const isSpokenTrail =
            effectiveActiveWordIndex !== null &&
            prevWordGlobalIdx >= 0 &&
            prevWordGlobalIdx < effectiveActiveWordIndex;
          const bridged = isNonWordBridgedInRange(idx);

          return token.isHighlighted ? (
            <strong
              key={`${scopeKey}-t-${idx}`}
              className={cn(
                "font-semibold transition-opacity duration-150",
                showColorGuide
                  ? "text-amber-800 dark:text-amber-300"
                  : "text-foreground",
                isSpokenTrail && "opacity-48",
                bridged &&
                  "bg-amber-500/24 py-[1px] text-amber-950 dark:bg-amber-400/26 dark:text-amber-100"
              )}
            >
              {token.text}
            </strong>
          ) : (
            <span
              key={`${scopeKey}-t-${idx}`}
              className={cn(
                "transition-opacity duration-150",
                isSpokenTrail && "opacity-48",
                bridged &&
                  "bg-amber-500/24 py-[1px] text-amber-950 dark:bg-amber-400/26 dark:text-amber-100"
              )}
            >
              {token.text}
            </span>
          );
        }

        const chunk = token.chunkId ? chunks.get(token.chunkId) : undefined;
        const selectionId = buildEnglishSelectionId(
          scopeKey,
          idx,
          token.text,
          chunk?.id
        );
        const isWordInRange = Boolean(activeRangeInfo?.set.has(token.wordIndex));
        const isSelected =
          !activeRangeInfo && selection?.activeTokenId === selectionId;
        const isChunkHovered = Boolean(
          !activeRangeInfo && chunk && hoveredChunkId === chunk.id && !isSelected
        );
        const globalWordIndex = wordIndexOffset + token.wordIndex;
        const readingState = resolveWordReadingState(
          globalWordIndex,
          effectiveActiveWordIndex
        );
        const toneInfo = wordTones.get(token.wordIndex);
        const toneClass = getWordToneClass(token.wordIndex, token.isHighlighted);
        const selectionTone = resolveSelectionTone(
          token.wordIndex,
          token.isHighlighted
        );

        return (
          <button
            key={`${scopeKey}-w-${idx}-${token.text.toLowerCase()}`}
            type="button"
            data-word-token="true"
            data-en-word-index={token.wordIndex}
            data-range-scope={scopeKey}
            data-range-selected={isWordInRange ? "true" : undefined}
            data-chunk-id={chunk?.id}
            data-chunk-canonical={chunk?.canonical}
            data-phrase-selected={chunk && isSelected ? "true" : undefined}
            data-word-selected={isSelected || isWordInRange ? "true" : undefined}
            data-selection-tone={
              isWordInRange
                ? "target"
                : isSelected
                  ? String(selectionTone)
                  : undefined
            }
            data-reading-state={readingState}
            data-word-role={toneInfo?.role}
            data-word-tone={
              showColorGuide && toneInfo?.tone !== undefined
                ? String(toneInfo.tone)
                : undefined
            }
            aria-label={
              chunk
                ? `${chunk.surface} kalıbının anlamını gör`
                : `${token.text} kelimesinin anlamını gör`
            }
            onPointerDown={(event) =>
              handleTokenPointerDown(token.wordIndex, event)
            }
            onContextMenu={(event) => {
              if (isRangeLocked || liveRange) event.preventDefault();
            }}
            onMouseEnter={() => {
              if (chunk && !liveRange) setHoveredChunkId(chunk.id);
            }}
            onMouseLeave={() => {
              if (chunk) {
                setHoveredChunkId((prev) => (prev === chunk.id ? null : prev));
              }
            }}
            onClick={(event) => {
              event.stopPropagation();
              if (shouldSuppressClick()) return;
              if (chunk) {
                lookup?.openChunkLookup({
                  selectionId,
                  scopeKey,
                  selectionTone,
                  chunk,
                  sentence,
                  turkishSentence,
                  isHighlighted: token.isHighlighted,
                  contextItem,
                  anchorEl: event.currentTarget,
                  accent,
                  rate,
                });
              } else {
                lookup?.openLookup({
                  tokenId: selectionId,
                  scopeKey,
                  selectionTone,
                  word: token.text,
                  sentence,
                  turkishSentence,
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
              "inline cursor-pointer select-none [-webkit-touch-callout:none] rounded-[6px] px-[2px] -mx-[2px] align-baseline",
              effectiveActiveWordIndex === null &&
                "transition-[background-color,color,opacity,box-shadow] duration-150",
              isRangeLocked ? "touch-none" : "touch-pan-y",
              "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
              !isWordInRange && toneClass,
              !isWordInRange &&
                (token.isHighlighted
                  ? cn(
                      "underline decoration-amber-500/60 decoration-[1.5px] underline-offset-[4px]",
                      !isSelected && "hover:bg-amber-500/18 hover:decoration-amber-500"
                    )
                  : chunk
                    ? cn(
                        "underline decoration-dotted decoration-foreground/30 decoration-[1.25px] underline-offset-[4px]",
                        !isSelected && "hover:bg-amber-500/14 hover:text-foreground"
                      )
                    : !isSelected && "hover:bg-amber-500/14 hover:text-foreground"),
              !isSelected && !isWordInRange && isChunkHovered && "bg-amber-500/14 text-foreground",
              !isSelected &&
                !isWordInRange &&
                readingState === "active" &&
                ACTIVE_SPOKEN_WORD_CLASS[readingSpeedMode],
              !isSelected &&
                !isWordInRange &&
                readingState === "spoken" &&
                "opacity-48",
              isSelected &&
                cn(
                  "px-[3px] -mx-[1px] py-[0.5px]",
                  SELECTION_TONE_CLASS[selectionTone]
                ),
              isWordInRange && getRangeEdgeClass(token.wordIndex)
            )}
          >
            {token.text}
          </button>
        );
      })}
    </span>
  );
});

export interface AlignedTurkishSentenceProps {
  text: string;
  scopeKey: string;
  englishSentence?: string;
  targetWord?: string;
  contextItem?: LexiconItem;
  accent?: "en-US" | "en-GB";
  rate?: 0.75 | 1;
  readingMode?: SentenceReadingMode;
}

/**
 * Çift yönlü hizalanmış Türkçe çeviri cümlesi:
 * - İngilizce kelime/kalıp/aralık seçildiğinde Türkçe karşılığını birebir aynı renkte aydınlatır.
 * - Türkçe kelimelere dokunulduğunda (TR → EN) veya sürüklenerek aralık seçildiğinde hem tüm
 *   Türkçe öbeği hem de yukarıdaki İngilizce karşılığını birebir aynı renkte aydınlatıp
 *   telaffuz + anlam kartını yukarıdaki cümleyi kapatmadan açar.
 * - Kart açılışında sıfır ek maliyet: çift yönlü harita yalnızca ilk hover/dokunuşta tembel hesaplanır.
 */
export const AlignedTurkishSentence = memo(function AlignedTurkishSentence({
  text,
  scopeKey,
  englishSentence,
  targetWord,
  contextItem,
  accent = "en-US",
  rate = 1,
  readingMode = "color-sync",
}: AlignedTurkishSentenceProps) {
  const lookup = useWordLookup();
  const selection = useWordLookupSelection();
  const activeSelection = selection?.activeSelection ?? null;
  const isScopeActive = Boolean(
    activeSelection && activeSelection.scopeKey === scopeKey
  );
  const canReverseAlign = Boolean(englishSentence?.trim());

  const [hoveredGroup, setHoveredGroup] = useState<number[] | null>(null);
  const [unalignedNotice, setUnalignedNotice] = useState<{
    wordIndex: number;
    text: string;
  } | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const handleCommitTurkishRange = useCallback(
    (startWordIndex: number, endWordIndex: number, anchorEl: HTMLElement) => {
      if (!englishSentence?.trim() || !lookup) return;
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
        noticeTimerRef.current = null;
      }
      setUnalignedNotice(null);
      lookup.openRangeLookup({
        scopeKey,
        direction: "tr-to-en",
        englishSentence,
        turkishSentence: text,
        startWordIndex,
        endWordIndex,
        targetWord,
        contextItem,
        anchorEl,
        accent,
        rate,
        autoSpeak: true,
      });
    },
    [
      accent,
      contextItem,
      englishSentence,
      lookup,
      rate,
      scopeKey,
      targetWord,
      text,
    ]
  );

  const {
    liveRange,
    isRangeLocked,
    handleTokenPointerDown,
    handleSurfacePointerDown,
    shouldSuppressClick,
  } = useSentenceRangeDrag({
    scopeKey,
    tokenAttr: "data-tr-word-index",
    enabled: Boolean(lookup && canReverseAlign),
    hapticsEnabled: lookup?.hapticsEnabled ?? true,
    onLockChange: lookup?.setRangeSelecting,
    onCommitRange: handleCommitTurkishRange,
  });

  // Tembel çift yönlü harita önbelleği (ilk hover/tıklamada dolar, kart açılışında 0 ms maliyet)
  const bidirCacheRef = useRef<{
    key: string;
    map: BidirectionalSentenceAlignment;
  } | null>(null);

  const resolveBidirectionalMap = useCallback((): BidirectionalSentenceAlignment | null => {
    if (!englishSentence?.trim()) return null;
    const key = `${englishSentence}\0${text}\0${targetWord ?? ""}\0${contextItem?.id ?? ""}\0${lookup?.bundle ? "b" : "0"}`;
    if (bidirCacheRef.current?.key === key) {
      return bidirCacheRef.current.map;
    }
    const computed = buildBidirectionalSentenceAlignment({
      englishSentence,
      turkishSentence: text,
      bundle: lookup?.bundle ?? null,
      targetWord,
      contextItem,
    });
    bidirCacheRef.current = { key, map: computed };
    return computed;
  }, [contextItem, englishSentence, lookup?.bundle, targetWord, text]);

  // Cümle değiştiğinde geçici bildirim ve hover durumunu temizle
  useEffect(() => {
    setHoveredGroup(null);
    setUnalignedNotice(null);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = null;
    }
  }, [scopeKey, text]);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const tokens = useMemo(() => tokenizeTurkishSentence(text), [text]);

  // Aktif seçimin Türkçe karşılık indeksleri:
  // Canlı sürükleme varken doğrudan sürüklenen aralık boyanır; aksi halde aktif seçim kullanılır.
  const matchedWordIndices = useMemo<number[]>(() => {
    if (liveRange) {
      const out: number[] = [];
      for (let w = liveRange.start; w <= liveRange.end; w += 1) {
        out.push(w);
      }
      return out;
    }
    if (!isScopeActive || !activeSelection) return [];
    if (
      activeSelection.matchedTurkishWordIndices &&
      activeSelection.matchedTurkishWordIndices.length > 0
    ) {
      return activeSelection.matchedTurkishWordIndices;
    }
    if (activeSelection.isRangeSelection) {
      return [];
    }
    const forward = alignSelectionToTurkish({
      turkish: text,
      result: activeSelection.result,
      bundle: lookup?.bundle ?? null,
      englishSentence: activeSelection.sentence,
      wordIndex: activeSelection.wordIndex,
      isHighlighted: activeSelection.isHighlighted,
      contextItem: activeSelection.contextItem,
      chunk: activeSelection.chunk,
    });
    return forward.matchedWordIndices;
  }, [activeSelection, isScopeActive, liveRange, lookup?.bundle, text]);

  const handleTurkishWordClick = useCallback(
    (
      wordIndex: number,
      wordText: string,
      anchorEl: HTMLElement
    ) => {
      if (!englishSentence?.trim() || !lookup) return;
      const map = resolveBidirectionalMap();
      const target = map?.turkishToEnglish.get(wordIndex) ?? null;

      if (target) {
        if (noticeTimerRef.current !== null) {
          window.clearTimeout(noticeTimerRef.current);
          noticeTimerRef.current = null;
        }
        setUnalignedNotice(null);
        lookup.openReverseLookup({
          target,
          scopeKey,
          readingMode,
          sentence: englishSentence,
          turkishSentence: text,
          contextItem,
          anchorEl,
          accent,
          rate,
        });
        return;
      }

      // Doğrudan İngilizce tekil karşılığı olmayan Türkçe dilbilgisi/akış kelimesi:
      // Sahte eşleşme üretmek yerine dürüst ve sessiz kısa bilgi göster.
      lookup.closeLookup();
      setUnalignedNotice({ wordIndex, text: wordText });
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
      noticeTimerRef.current = window.setTimeout(() => {
        setUnalignedNotice(null);
        noticeTimerRef.current = null;
      }, 2200);
    },
    [
      accent,
      contextItem,
      englishSentence,
      lookup,
      rate,
      readingMode,
      resolveBidirectionalMap,
      scopeKey,
    ]
  );

  const handleTurkishWordPointerEnter = useCallback(
    (wordIndex: number, pointerType: string) => {
      if (!canReverseAlign || pointerType !== "mouse" || liveRange) return;
      const map = resolveBidirectionalMap();
      const group = map?.turkishGroupByIndex.get(wordIndex) ?? null;
      setHoveredGroup(group);
    },
    [canReverseAlign, liveRange, resolveBidirectionalMap]
  );

  if (!canReverseAlign && matchedWordIndices.length === 0) {
    return <>{text}</>;
  }

  const matchedSet = new Set(matchedWordIndices);
  const hoveredSet = !liveRange && hoveredGroup ? new Set(hoveredGroup) : null;
  const activeTone: TurkishAlignmentTone | null = liveRange
    ? "target"
    : activeSelection
      ? activeSelection.tone
      : null;
  const toneClass = activeTone ? SELECTION_TONE_CLASS[activeTone] : "";
  const toneAttr = activeTone ? String(activeTone) : undefined;
  const isRangeHighlighted = Boolean(
    liveRange || (isScopeActive && activeSelection?.isRangeSelection)
  );

  // Bitişik eşleşen kelimeleri tek kesintisiz vurgu bloğunda birleştirirken her kelimeyi tıklanabilir tut
  type TurkishRenderSegment =
    | { kind: "highlighted-group"; tokenIndices: number[] }
    | { kind: "token"; tokenIndex: number };

  const segments: TurkishRenderSegment[] = [];
  let i = 0;
  while (i < tokens.length) {
    const tok = tokens[i];
    if (tok.isWord && matchedSet.has(tok.wordIndex)) {
      const groupIndices: number[] = [i];
      let j = i + 1;
      while (j + 1 < tokens.length) {
        const sep = tokens[j];
        const nextTok = tokens[j + 1];
        if (
          !sep.isWord &&
          /^\s+$/.test(sep.text) &&
          nextTok.isWord &&
          matchedSet.has(nextTok.wordIndex)
        ) {
          groupIndices.push(j, j + 1);
          j += 2;
        } else {
          break;
        }
      }
      segments.push({ kind: "highlighted-group", tokenIndices: groupIndices });
      i = j;
    } else {
      segments.push({ kind: "token", tokenIndex: i });
      i += 1;
    }
  }

  const renderWordButton = (
    tokIdx: number,
    inHighlightedGroup: boolean
  ) => {
    const tok = tokens[tokIdx];
    const isHovered =
      !inHighlightedGroup && Boolean(hoveredSet?.has(tok.wordIndex));
    const isUnalignedPulse = unalignedNotice?.wordIndex === tok.wordIndex;

    if (!canReverseAlign) {
      return <span key={`${scopeKey}-tr-w-${tokIdx}`}>{tok.text}</span>;
    }

    return (
      <button
        key={`${scopeKey}-tr-w-${tokIdx}`}
        type="button"
        data-tr-word-token="true"
        data-tr-word-index={tok.wordIndex}
        data-range-scope={scopeKey}
        data-tr-selected={inHighlightedGroup ? "true" : undefined}
        data-range-selected={
          inHighlightedGroup && isRangeHighlighted ? "true" : undefined
        }
        aria-label={`${tok.text} kelimesinin İngilizce karşılığını gör`}
        onPointerDown={(event) => handleTokenPointerDown(tok.wordIndex, event)}
        onContextMenu={(event) => {
          if (isRangeLocked || liveRange) event.preventDefault();
        }}
        onPointerEnter={(event) =>
          handleTurkishWordPointerEnter(tok.wordIndex, event.pointerType)
        }
        onPointerLeave={() => setHoveredGroup(null)}
        onClick={(event) => {
          event.stopPropagation();
          if (shouldSuppressClick()) return;
          const anchor =
            inHighlightedGroup && event.currentTarget.parentElement
              ? event.currentTarget.parentElement
              : event.currentTarget;
          handleTurkishWordClick(tok.wordIndex, tok.text, anchor);
        }}
        className={cn(
          "inline cursor-pointer select-none [-webkit-touch-callout:none] align-baseline transition-[background-color,color,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
          isRangeLocked ? "touch-none" : "touch-pan-y",
          inHighlightedGroup
            ? "rounded-[4px] bg-transparent text-inherit [font:inherit]"
            : cn(
                "rounded-[5px] px-[1.5px] -mx-[1.5px]",
                isHovered && "bg-foreground/[0.08] text-foreground",
                isUnalignedPulse &&
                  "bg-foreground/[0.07] text-foreground/75 ring-1 ring-foreground/15"
              )
        )}
      >
        {tok.text}
      </button>
    );
  };

  return (
    <span
      data-range-surface="true"
      onPointerDown={handleSurfacePointerDown}
      className={cn(isRangeLocked && "select-none touch-none")}
    >
      {segments.map((seg, segIdx) => {
        if (seg.kind === "highlighted-group") {
          return (
            <mark
              key={`${scopeKey}-tr-m-${segIdx}`}
              data-tr-aligned="true"
              data-range-live={liveRange ? "true" : undefined}
              data-tr-tone={toneAttr}
              className={cn(
                "inline rounded-[6px] px-[3px] -mx-[1px] py-[0.5px] font-medium transition-[background-color,color,box-shadow] duration-150 [box-decoration-break:clone]",
                toneClass,
                liveRange &&
                  "ring-[1.5px] ring-amber-500/80 shadow-[0_0_0_2px_rgba(245,158,11,0.16)] dark:ring-amber-400/85"
              )}
            >
              {seg.tokenIndices.map((ti) =>
                tokens[ti].isWord ? (
                  renderWordButton(ti, true)
                ) : (
                  <span key={`${scopeKey}-tr-s-${ti}`}>{tokens[ti].text}</span>
                )
              )}
            </mark>
          );
        }

        const tok = tokens[seg.tokenIndex];
        if (!tok.isWord) {
          return (
            <span key={`${scopeKey}-tr-t-${seg.tokenIndex}`}>{tok.text}</span>
          );
        }
        return renderWordButton(seg.tokenIndex, false);
      })}
      {unalignedNotice ? (
        <span
          data-testid="tr-unaligned-note"
          role="status"
          aria-live="polite"
          className="mt-1 block text-[11px] leading-snug text-muted-foreground/80"
        >
          “{unalignedNotice.text}” cümle akışından geliyor — tekil İngilizce
          karşılığı yok.
        </span>
      ) : null}
    </span>
  );
});

