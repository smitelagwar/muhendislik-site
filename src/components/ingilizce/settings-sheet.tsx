"use client";

import {
  memo,
  startTransition,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Database,
  GraduationCap,
  HardDrive,
  Headphones,
  Layers,
  Loader2,
  Monitor,
  Moon,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Square,
  Sun,
  Volume2,
  WifiOff,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  loadAudioQuizStats,
  subscribeAudioQuizStats,
  type AudioQuizStats,
} from "@/lib/ingilizce/audio-quiz";
import { getDeckMeta, getDeckSections } from "@/lib/ingilizce/deck";
import { computeGrammarStats } from "@/lib/ingilizce/grammar-curriculum";
import {
  countInteractiveLabsProgress,
  loadInteractiveLabsProgress,
  subscribeInteractiveLabsProgress,
  type InteractiveLabsProgressSnapshot,
} from "@/lib/ingilizce/grammar-interactive-storage";
import {
  computeListeningStats,
  loadListeningProgress,
  subscribeListeningComprehensionProgress,
  type ListeningComprehensionProgress,
} from "@/lib/ingilizce/listening-comprehension";
import {
  computeLabOverallStats,
  createEmptyGrammarLabSnapshot,
} from "@/lib/ingilizce/grammar-lab-srs";
import type { GrammarLabSnapshot } from "@/lib/ingilizce/grammar-lab-types";
import { createEmptyGrammarSnapshot } from "@/lib/ingilizce/grammar-storage";
import type { GrammarStoreSnapshot } from "@/lib/ingilizce/grammar-types";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import { isLexiconCachedOffline } from "@/lib/ingilizce/lexicon-loader";
import {
  isLocalNeuralSupported,
  listStoredLocalNeuralVoices,
  subscribeLocalNeuralStorage,
} from "@/lib/ingilizce/local-neural-tts";
import {
  computeSettingsDrillVariants,
  EASE_OUT_EXPO,
  shouldDismissSheetDrag,
  SPRING_BUTTON,
  SPRING_SETTINGS_DRILL,
  SPRING_TAB,
} from "@/lib/ingilizce/motion-presets";
import { useOnlineStatus } from "@/lib/ingilizce/pwa";
import {
  buildSettingsCategorySummaries,
  canGoBackSettings,
  computeSettingsProgressStats,
  createInitialSettingsNav,
  getCurrentSettingsRoute,
  getSettingsBackLabel,
  getSettingsRouteTitle,
  MAIN_SETTINGS_CATEGORY_ORDER,
  popSettingsCategory,
  pushSettingsCategory,
  searchSettingsEntries,
  SETTINGS_CATEGORIES,
  type SettingsCategoryId,
  type SettingsNavState,
} from "@/lib/ingilizce/settings-navigation";
import {
  clearCachedAudio,
  getCachedAudioStats,
  listBrowserEnglishVoices,
  speakText,
  stopSpeech,
  subscribeSpeechVoices,
  unlockAudioPlayback,
  type BrowserVoiceInfo,
  type CachedAudioStats,
} from "@/lib/ingilizce/speech";
import {
  getDefaultVoiceForEngine,
  getLocalNeuralVoiceMeta,
  resolveLocalNeuralTurkishVoiceId,
  resolveVoiceForAccentSwitch,
  resolveVoiceForEngine,
  TTS_ENGINES,
  TTS_PREVIEW_SINGLE_TEXT,
  type TtsEngineId,
} from "@/lib/ingilizce/tts-catalog";
import type {
  DeckCursorMap,
  DeckId,
  EnglishSettings,
  LexiconBundle,
  ProgressRecord,
} from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { PWAInstallButton } from "./pwa-controls";
import {
  SectionPickerSheet,
  type SectionPickerOption,
} from "./section-picker-sheet";
import { VoiceManager, type VoiceManagerTab } from "./voice-manager";

type SettingsResetTarget = "cards" | "grammar" | "audio-quiz" | "all";

export interface SettingsSheetProps {
  open: boolean;
  onClose: () => void;
  bundle: LexiconBundle | null;
  progress?: Record<string, ProgressRecord>;
  deckCursor?: DeckCursorMap;
  grammarSnapshot?: GrammarStoreSnapshot;
  grammarLabSnapshot?: GrammarLabSnapshot;
  activeDeck: DeckId | null;
  settings: EnglishSettings;
  onUpdateSettings: (patch: Partial<EnglishSettings>) => void;
  onJumpToSection: (section: string) => void;
  onRestartDeck: () => void;
  onResetCards?: () => void;
  onResetGrammar?: () => void;
  onResetAudioQuiz?: () => void;
  onResetAll: () => void;
}

interface ToggleRowProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  testId: string;
}

const ToggleRow = memo(function ToggleRow({
  label,
  description,
  checked,
  onChange,
  testId,
}: ToggleRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      data-testid={testId}
      onClick={() => onChange(!checked)}
      className="flex min-h-[54px] w-full items-center justify-between gap-4 px-3.5 py-2.5 text-left transition-colors hover:bg-foreground/[0.025] active:bg-foreground/[0.05] touch-manipulation"
    >
      <div className="min-w-0">
        <div className="text-sm font-medium text-foreground">{label}</div>
        {description ? (
          <div className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            {description}
          </div>
        ) : null}
      </div>
      <span
        aria-hidden="true"
        className={cn(
          "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200",
          checked ? "bg-primary" : "bg-foreground/15"
        )}
      >
        <m.span
          initial={false}
          animate={{ x: checked ? 20 : 0 }}
          transition={SPRING_TAB}
          className={cn(
            "inline-block h-6 w-6 rounded-full shadow-sm",
            checked ? "bg-primary-foreground" : "bg-white"
          )}
        />
      </span>
    </button>
  );
});

const CATEGORY_VISUALS: Record<
  SettingsCategoryId,
  {
    Icon: typeof SlidersHorizontal;
    iconBoxClass: string;
  }
> = {
  deck: {
    Icon: Compass,
    iconBoxClass: "bg-secondary text-foreground/85",
  },
  general: {
    Icon: SlidersHorizontal,
    iconBoxClass: "bg-secondary text-foreground/85",
  },
  study: {
    Icon: Layers,
    iconBoxClass:
      "bg-indigo-500/12 text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-300",
  },
  audio: {
    Icon: Volume2,
    iconBoxClass:
      "bg-sky-500/12 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300",
  },
  listening: {
    Icon: Headphones,
    iconBoxClass:
      "bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300",
  },
  data: {
    Icon: Database,
    iconBoxClass:
      "bg-slate-500/12 text-slate-700 dark:bg-slate-400/15 dark:text-slate-200",
  },
};

interface SettingsSheetContentProps extends Omit<SettingsSheetProps, "open"> {
  activatedNonce: number;
  resetNonce: number;
  isOpenRef: { current: boolean };
  escapeHandlerRef: { current: (() => void) | null };
  onGrabPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void;
}

export const SettingsSheet = memo(function SettingsSheet({
  open,
  onClose,
  ...rest
}: SettingsSheetProps) {
  const prefersReducedMotion = useReducedMotion();
  const [renderedOpen, setRenderedOpen] = useState(open);
  const [entered, setEntered] = useState(false);
  const [activatedNonce, setActivatedNonce] = useState(0);
  const [resetNonce, setResetNonce] = useState(0);
  const isOpenRef = useRef(open);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const escapeHandlerRef = useRef<(() => void) | null>(null);
  const onCloseRef = useRef(onClose);

  useLayoutEffect(() => {
    isOpenRef.current = open;
    onCloseRef.current = onClose;
  }, [open, onClose]);

  // Sync keep-alive visibility, smooth first-mount glide, deferred post-glide refresh, and quiet post-close reset
  useEffect(() => {
    if (open) {
      const raf = window.requestAnimationFrame(() => {
        setRenderedOpen(true);
        setEntered(true);
      });
      const refreshTimer = window.setTimeout(() => {
        startTransition(() => setActivatedNonce((n) => n + 1));
      }, 230);
      return () => {
        window.cancelAnimationFrame(raf);
        window.clearTimeout(refreshTimer);
      };
    }
    const closeTimer = window.setTimeout(() => {
      setEntered(false);
      setRenderedOpen(false);
      startTransition(() => setResetNonce((n) => n + 1));
    }, 210);
    return () => window.clearTimeout(closeTimer);
  }, [open]);

  // Keep `inert` synced when closed so hidden keep-alive sheet never traps focus
  useEffect(() => {
    const el = backdropRef.current as (HTMLDivElement & { inert?: boolean }) | null;
    if (!el) return;
    el.inert = !open;
  }, [open]);

  // Escape key handled at shell level so body never re-renders on open/close
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      if (escapeHandlerRef.current) {
        escapeHandlerRef.current();
      } else {
        stopSpeech();
        onCloseRef.current();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // Zero-React-render native pointer drag-to-dismiss on mobile grab handle & header
  const handleGrabPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!isOpenRef.current) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const sheetEl = sheetRef.current;
      if (!sheetEl) return;

      const startY = event.clientY;
      let lastY = startY;
      let lastTime = performance.now();
      let velocityY = 0;
      let dragging = false;

      const onMove = (e: PointerEvent) => {
        const dy = Math.max(0, e.clientY - startY);
        if (!dragging && dy < 6) return;
        dragging = true;
        const now = performance.now();
        const dt = Math.max(1, now - lastTime);
        velocityY = ((e.clientY - lastY) / dt) * 1000;
        lastY = e.clientY;
        lastTime = now;
        sheetEl.style.transition = "none";
        sheetEl.style.transform = `translate3d(0, ${dy}px, 0)`;
      };

      const finish = (e: PointerEvent) => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", finish);
        window.removeEventListener("pointercancel", finish);
        if (!dragging) return;
        const dy = Math.max(0, e.clientY - startY);
        sheetEl.style.transition = "";
        sheetEl.style.transform = "";
        if (shouldDismissSheetDrag(dy, velocityY)) {
          stopSpeech();
          onCloseRef.current();
        }
      };

      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerup", finish);
      window.addEventListener("pointercancel", finish);
    },
    []
  );

  const isVisible = open || renderedOpen;
  const isShowing = open && entered;

  return (
    <div
      ref={backdropRef}
      aria-hidden={!open || undefined}
      style={{
        visibility: isVisible ? "visible" : "hidden",
        pointerEvents: open ? "auto" : "none",
        contain: !isVisible ? "strict" : undefined,
      }}
      className={cn(
        "fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 transition-opacity duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] sm:items-center sm:p-4 md:bg-black/50 md:backdrop-blur-[4px]",
        isShowing ? "opacity-100" : "opacity-0"
      )}
      role="dialog"
      aria-modal={open ? "true" : undefined}
      aria-labelledby="settings-sheet-title"
      onClick={() => {
        if (!open) return;
        stopSpeech();
        onClose();
      }}
    >
      <div
        ref={sheetRef}
        data-testid={open ? "settings-sheet" : undefined}
        className={cn(
          "glass-sheet flex max-h-[88dvh] w-full max-w-[540px] flex-col overflow-hidden rounded-t-3xl transition-[transform,opacity] ease-[cubic-bezier(0.22,1,0.36,1)] sm:max-h-[84dvh] sm:rounded-3xl",
          prefersReducedMotion ? "duration-100" : "duration-200",
          isShowing
            ? "translate-y-0 opacity-100"
            : prefersReducedMotion
              ? "translate-y-0 opacity-0"
              : "translate-y-7 opacity-0"
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <SettingsSheetContent
          {...rest}
          onClose={onClose}
          activatedNonce={activatedNonce}
          resetNonce={resetNonce}
          isOpenRef={isOpenRef}
          escapeHandlerRef={escapeHandlerRef}
          onGrabPointerDown={handleGrabPointerDown}
        />
      </div>
    </div>
  );
});

const SettingsSheetContent = memo(function SettingsSheetContent({
  onClose,
  bundle,
  progress,
  deckCursor,
  grammarSnapshot,
  grammarLabSnapshot,
  activeDeck,
  settings,
  onUpdateSettings,
  onJumpToSection,
  onRestartDeck,
  onResetCards,
  onResetGrammar,
  onResetAudioQuiz,
  onResetAll,
  activatedNonce,
  resetNonce,
  isOpenRef,
  escapeHandlerRef,
  onGrabPointerDown,
}: SettingsSheetContentProps) {
  const prefersReducedMotion = useReducedMotion();
  const [nav, setNav] = useState<SettingsNavState>(() =>
    createInitialSettingsNav()
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [confirmResetTarget, setConfirmResetTarget] =
    useState<SettingsResetTarget | null>(null);
  const [audioQuizStats, setAudioQuizStats] = useState<AudioQuizStats>(() =>
    loadAudioQuizStats()
  );
  const [interactiveLabsSnap, setInteractiveLabsSnap] =
    useState<InteractiveLabsProgressSnapshot>(() =>
      loadInteractiveLabsProgress()
    );
  const [listeningSnap, setListeningSnap] =
    useState<ListeningComprehensionProgress>(() => loadListeningProgress());
  const [browserPreviewState, setBrowserPreviewState] = useState<
    "idle" | "loading" | "playing"
  >("idle");
  // Lazy-loaded when entering Audio subpage so opening Settings never stalls on speechSynthesis.getVoices()
  const [browserVoices, setBrowserVoices] = useState<BrowserVoiceInfo[]>([]);
  const [storedLocalVoices, setStoredLocalVoices] = useState<string[]>([]);
  const [voiceManagerTab, setVoiceManagerTab] = useState<VoiceManagerTab>("en");
  const [audioCacheStats, setAudioCacheStats] = useState<CachedAudioStats>({
    count: 0,
    bytes: 0,
  });
  const [lexiconOfflineReady, setLexiconOfflineReady] = useState(false);
  const [voicePickerOpen, setVoicePickerOpen] = useState(false);
  const [sectionPickerOpen, setSectionPickerOpen] = useState(false);
  const isOnline = useOnlineStatus();
  const localNeuralSupported = isLocalNeuralSupported();
  const mountedRef = useRef(true);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const voiceManagerAnchorRef = useRef<HTMLDivElement | null>(null);

  const currentRoute = getCurrentSettingsRoute(nav);
  const canGoBack = canGoBackSettings(nav);
  const routeTitle = getSettingsRouteTitle(currentRoute);
  const backLabel = getSettingsBackLabel(nav);

  // Reset drill-down route & search quietly AFTER the close glide completes
  useEffect(() => {
    if (resetNonce === 0) return;
    const timer = window.setTimeout(() => {
      setNav(createInitialSettingsNav());
      setSearchQuery("");
      setConfirmResetTarget(null);
      setVoicePickerOpen(false);
      setSectionPickerOpen(false);
      setBrowserPreviewState("idle");
    }, 0);
    return () => window.clearTimeout(timer);
  }, [resetNonce]);

  const navigateToCategory = useCallback(
    (category: SettingsCategoryId, options?: { voiceTab?: VoiceManagerTab }) => {
      if (options?.voiceTab) {
        setVoiceManagerTab(options.voiceTab);
      }
      setSearchQuery("");
      setConfirmResetTarget(null);
      setNav((prev) => pushSettingsCategory(prev, category));
    },
    []
  );

  const navigateBack = useCallback(() => {
    setConfirmResetTarget(null);
    setNav((prev) => popSettingsCategory(prev));
  }, []);

  // Reset scroll to top cleanly when switching between root and subcategories
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [currentRoute]);

  useEffect(() => {
    if (activatedNonce === 0) return;
    const timer = window.setTimeout(() => {
      if (isOpenRef.current) {
        setAudioQuizStats(loadAudioQuizStats());
        setInteractiveLabsSnap(loadInteractiveLabsProgress());
        setListeningSnap(loadListeningProgress());
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [activatedNonce, isOpenRef]);

  useEffect(() => {
    const unsubQuiz = subscribeAudioQuizStats(() => {
      if (isOpenRef.current) setAudioQuizStats(loadAudioQuizStats());
    });
    const unsubLabs = subscribeInteractiveLabsProgress(() => {
      if (isOpenRef.current) setInteractiveLabsSnap(loadInteractiveLabsProgress());
    });
    const unsubListen = subscribeListeningComprehensionProgress(() => {
      if (isOpenRef.current) setListeningSnap(loadListeningProgress());
    });
    return () => {
      unsubQuiz();
      unsubLabs();
      unsubListen();
    };
  }, [isOpenRef]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopSpeech();
    };
  }, []);

  // Defer offline storage, OPFS neural voice list, and cache stats until AFTER the 200ms open glide settles
  useEffect(() => {
    if (activatedNonce === 0 && !isOpenRef.current) return;
    let active = true;
    const refreshStorage = () => {
      void Promise.all([
        getCachedAudioStats().catch(() => ({ count: 0, bytes: 0 })),
        isLexiconCachedOffline().catch(() => false),
        listStoredLocalNeuralVoices().catch(() => [] as string[]),
      ]).then(([stats, cached, voiceIds]) => {
        if (!active) return;
        setAudioCacheStats(stats);
        setLexiconOfflineReady(cached);
        setStoredLocalVoices(voiceIds);
      });
    };
    refreshStorage();
    const unsub = subscribeLocalNeuralStorage(refreshStorage);
    return () => {
      active = false;
      unsub();
    };
  }, [activatedNonce, isOpenRef, settings.ttsEngine, settings.ttsVoice]);

  const handleClearAudioCache = async () => {
    await clearCachedAudio();
    const nextStats = await getCachedAudioStats();
    if (mountedRef.current) {
      setAudioCacheStats(nextStats);
    }
    toast.success("Ses önbelleği temizlendi.");
  };

  // Load browser SpeechSynthesis voices lazily ONLY when Audio subpage is active (zero IPC stall on sheet open)
  useEffect(() => {
    if (currentRoute !== "audio") return;
    const refresh = () => {
      setBrowserVoices(listBrowserEnglishVoices(settings.accent));
    };
    const timer = window.setTimeout(refresh, 60);
    const unsub = subscribeSpeechVoices(refresh);
    return () => {
      window.clearTimeout(timer);
      unsub();
    };
  }, [currentRoute, settings.accent]);

  // Expose Escape handler via ref so shell doesn't re-render body on open/close
  useEffect(() => {
    escapeHandlerRef.current = () => {
      if (canGoBack) {
        navigateBack();
      } else if (searchQuery.trim().length > 0) {
        setSearchQuery("");
      } else {
        stopSpeech();
        onClose();
      }
    };
    return () => {
      escapeHandlerRef.current = null;
    };
  }, [canGoBack, escapeHandlerRef, navigateBack, onClose, searchQuery]);

  const deckMeta = activeDeck ? getDeckMeta(activeDeck) : null;
  const deckSections = useMemo(
    () => (bundle && activeDeck ? getDeckSections(bundle, activeDeck) : []),
    [bundle, activeDeck]
  );
  const isCefrDeck = Boolean(
    activeDeck && ["A1", "A2", "B1", "B2", "C1", "C2"].includes(activeDeck)
  );

  const progressStats = useMemo(
    () => computeSettingsProgressStats(progress),
    [progress]
  );
  const hasCardCursorProgress = useMemo(
    () =>
      Object.values(deckCursor ?? {}).some(
        (cursor) => typeof cursor === "number" && cursor > 0
      ),
    [deckCursor]
  );
  const hasCardProgress =
    progressStats.reviewedCount > 0 || hasCardCursorProgress;

  const grammarStats = useMemo(
    () => computeGrammarStats(grammarSnapshot ?? createEmptyGrammarSnapshot()),
    [grammarSnapshot]
  );
  const grammarLabStats = useMemo(
    () =>
      computeLabOverallStats(
        grammarLabSnapshot ?? createEmptyGrammarLabSnapshot()
      ),
    [grammarLabSnapshot]
  );
  const interactiveLabsCounts = useMemo(
    () => countInteractiveLabsProgress(interactiveLabsSnap),
    [interactiveLabsSnap]
  );
  const hasGrammarProgress = Boolean(
    grammarStats.completedUnits > 0 ||
      grammarStats.readUnits > 0 ||
      grammarStats.solvedExercises > 0 ||
      grammarStats.mistakeCount > 0 ||
      grammarSnapshot?.lastUnitId ||
      grammarLabStats.totalCompleted > 0 ||
      grammarLabStats.activeSrsCount > 0 ||
      grammarLabStats.totalMistakeEvents > 0 ||
      interactiveLabsCounts.total > 0
  );
  const listeningStats = useMemo(
    () => computeListeningStats(listeningSnap),
    [listeningSnap]
  );
  const hasAudioQuizProgress =
    audioQuizStats.totalAnswered > 0 ||
    audioQuizStats.bestStreak > 0 ||
    listeningStats.answeredCount > 0;

  const totalLexiconCount = bundle?.items.length ?? 9700;

  const summaries = useMemo(
    () =>
      buildSettingsCategorySummaries({
        settings,
        activeDeck,
        storedLocalVoices,
        lexiconOfflineReady,
        audioCacheCount: audioCacheStats.count,
        audioCacheBytes: audioCacheStats.bytes,
        knownCount: progressStats.knownCount,
        unknownCount: progressStats.unknownCount,
        grammarCompletedUnits: grammarStats.completedUnits,
        grammarSolvedExercises: grammarStats.solvedExercises,
        audioQuizAnswered: audioQuizStats.totalAnswered,
      }),
    [
      activeDeck,
      audioCacheStats.bytes,
      audioCacheStats.count,
      audioQuizStats.totalAnswered,
      grammarStats.completedUnits,
      grammarStats.solvedExercises,
      lexiconOfflineReady,
      progressStats.knownCount,
      progressStats.unknownCount,
      settings,
      storedLocalVoices,
    ]
  );

  const searchResults = useMemo(
    () => searchSettingsEntries(searchQuery, Boolean(activeDeck && deckMeta)),
    [activeDeck, deckMeta, searchQuery]
  );

  // Audio helpers
  const activeEngine: TtsEngineId = settings.ttsEngine;
  const isLocalNeuralEngine = activeEngine === "local-neural";
  const effectiveBrowserVoice = resolveVoiceForEngine(
    "browser",
    settings.ttsVoice
  );

  const handleEngineChange = (nextEngine: TtsEngineId) => {
    if (nextEngine === activeEngine) return;
    stopSpeech();
    setBrowserPreviewState("idle");

    if (nextEngine === "local-neural" && !localNeuralSupported) {
      toast.error(
        "Bu tarayıcı yerel nöral ses (WebAssembly/OPFS) desteklemiyor."
      );
      return;
    }

    const nextVoice =
      nextEngine === "local-neural"
        ? resolveVoiceForEngine("local-neural", settings.ttsVoice)
        : getDefaultVoiceForEngine("browser");

    onUpdateSettings({
      ttsEngine: nextEngine,
      ttsVoice: nextVoice,
    });
  };

  const handleAccentChange = (nextAccent: "en-US" | "en-GB") => {
    if (nextAccent === settings.accent) return;
    stopSpeech();
    setBrowserPreviewState("idle");
    const nextVoice =
      activeEngine === "local-neural"
        ? resolveVoiceForAccentSwitch(
            settings.ttsVoice,
            nextAccent,
            storedLocalVoices
          )
        : "auto";
    onUpdateSettings({
      accent: nextAccent,
      ttsVoice: nextVoice,
    });
  };

  const handleBrowserPreview = () => {
    unlockAudioPlayback();
    if (browserPreviewState !== "idle") {
      stopSpeech();
      setBrowserPreviewState("idle");
      return;
    }
    setBrowserPreviewState("loading");
    const started = speakText(TTS_PREVIEW_SINGLE_TEXT, {
      engine: "browser",
      voice: effectiveBrowserVoice,
      accent: settings.accent,
      rate: settings.rate,
      strict: true,
      onStart: () => {
        if (mountedRef.current) setBrowserPreviewState("playing");
      },
      onEnd: () => {
        if (mountedRef.current) setBrowserPreviewState("idle");
      },
      onCancel: () => {
        if (mountedRef.current) setBrowserPreviewState("idle");
      },
      onError: (msg) => {
        if (mountedRef.current) setBrowserPreviewState("idle");
        if (msg) toast.error(msg);
      },
    });
    if (!started && mountedRef.current) {
      setBrowserPreviewState("idle");
      toast.error("Bu tarayıcıda seslendirme başlatılamadı.");
    }
  };

  const storedTurkishVoices = useMemo(
    () =>
      storedLocalVoices.filter(
        (id) => getLocalNeuralVoiceMeta(id)?.lang === "tr-TR"
      ),
    [storedLocalVoices]
  );
  const resolvedTrNeuralId =
    storedTurkishVoices.length > 0
      ? resolveLocalNeuralTurkishVoiceId(
          settings.ttsTurkishVoice,
          storedTurkishVoices
        )
      : null;
  const activeTrNeuralMeta = resolvedTrNeuralId
    ? getLocalNeuralVoiceMeta(resolvedTrNeuralId)
    : null;
  const usingTrNeuralInListening =
    isLocalNeuralEngine && Boolean(activeTrNeuralMeta);
  const trStatusText = usingTrNeuralInListening
    ? `${activeTrNeuralMeta!.label} (Nöral Türkçe · Çevrimdışı)`
    : activeTrNeuralMeta
      ? `Cihaz sesi (${activeTrNeuralMeta.label} indirili — Nöral motora geçin)`
      : "Cihaz sesi (Türkçe AI sesi indirilmedi)";

  const drillVariants = computeSettingsDrillVariants(
    nav.direction,
    Boolean(prefersReducedMotion)
  );

  return (
    <>
      {/* Mobile grab handle */}
      <div
        onPointerDown={onGrabPointerDown}
        className="flex cursor-grab justify-center pt-2.5 pb-1 active:cursor-grabbing sm:hidden touch-none"
      >
        <span className="h-1 w-10 rounded-full bg-foreground/20" />
      </div>

      {/* Dynamic Sticky Navigation Header */}
      <div
        onPointerDown={onGrabPointerDown}
        className="relative flex min-h-[56px] shrink-0 items-center justify-between gap-2 border-b border-border/70 px-4 py-2 sm:px-5"
      >
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            <AnimatePresence mode="wait" initial={false}>
              {canGoBack ? (
                <m.button
                  key={`back-${backLabel}`}
                  type="button"
                  data-testid="settings-back-btn"
                  aria-label={`${backLabel} ekranına dön`}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -6 }}
                  transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={navigateBack}
                  className="-ml-1.5 inline-flex min-h-[44px] shrink-0 items-center gap-0.5 rounded-xl px-2 text-sm font-medium text-foreground transition-colors hover:bg-foreground/[0.06] active:scale-[0.97]"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  <span>{backLabel}</span>
                </m.button>
              ) : null}
            </AnimatePresence>

            <AnimatePresence mode="wait" initial={false}>
              <m.h2
                key={`title-${currentRoute}`}
                id="settings-sheet-title"
                initial={{
                  opacity: 0,
                  x: prefersReducedMotion ? 0 : nav.direction * 10,
                }}
                animate={{ opacity: 1, x: 0 }}
                exit={{
                  opacity: 0,
                  x: prefersReducedMotion ? 0 : nav.direction * -8,
                }}
                transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                className={cn(
                  "truncate font-semibold tracking-tight text-foreground",
                  canGoBack ? "text-base" : "text-lg"
                )}
              >
                {canGoBack ? routeTitle : "Ayarlar"}
              </m.h2>
            </AnimatePresence>
          </div>

          <m.button
            type="button"
            data-testid="settings-close-btn"
            whileTap={{ scale: 0.92 }}
            transition={SPRING_BUTTON}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => {
              stopSpeech();
              onClose();
            }}
            aria-label="Ayarları kapat"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </m.button>
        </div>

        {/* Animated Drill-Down Body (GPU-only, zero popLayout FLIP stall) */}
        <div
          ref={scrollRef}
          className="relative flex-1 overflow-x-hidden overflow-y-auto px-4 pt-3.5 pb-6 sm:px-5"
        >
          <m.div
            key={currentRoute}
            initial={
              nav.stack.length === 1 && currentRoute === "root" && nav.direction === 1
                ? false
                : drillVariants.initial
            }
            animate={{
              ...drillVariants.animate,
              transition: SPRING_SETTINGS_DRILL,
            }}
            className="w-full"
          >
              {/* ================= ROOT MENU ================= */}
              {currentRoute === "root" ? (
                <div className="space-y-4">
                  {/* Compact instant search bar */}
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      role="searchbox"
                      inputMode="search"
                      enterKeyHint="search"
                      autoComplete="off"
                      data-testid="settings-search-input"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Ayarlarda ara (tema, türkçe ses, hız...)"
                      aria-label="Ayarlarda ara"
                      className="min-h-[44px] w-full rounded-2xl border border-border/75 bg-background/65 pr-10 pl-10 text-sm text-foreground placeholder:text-muted-foreground/80 transition-colors focus:border-foreground/40 focus:bg-background/90 focus:outline-none"
                    />
                    {searchQuery.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        aria-label="Aramayı temizle"
                        className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>

                  {/* Instant Search Results OR Categorized Root List */}
                  {searchQuery.trim().length > 0 ? (
                    <div
                      data-testid="settings-search-results"
                      className="overflow-hidden rounded-2xl border border-border/75 bg-background/55 divide-y divide-border/55"
                    >
                      {searchResults.length > 0 ? (
                        searchResults.map((entry) => {
                          const cat = SETTINGS_CATEGORIES[entry.category];
                          const { Icon, iconBoxClass } =
                            CATEGORY_VISUALS[entry.category];
                          return (
                            <button
                              key={entry.id}
                              type="button"
                              data-testid={`settings-search-hit-${entry.id}`}
                              onClick={() =>
                                navigateToCategory(entry.category, {
                                  voiceTab: entry.voiceTab,
                                })
                              }
                              className="group flex min-h-[60px] w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-foreground/[0.035] active:bg-foreground/[0.06] touch-manipulation"
                            >
                              <span
                                className={cn(
                                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                                  iconBoxClass
                                )}
                              >
                                <Icon className="h-4 w-4" aria-hidden="true" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="truncate text-sm font-medium text-foreground">
                                  {entry.label}
                                </div>
                                <div className="mt-0.5 truncate text-xs text-muted-foreground">
                                  {cat.title} · {entry.subtitle}
                                </div>
                              </div>
                              <ChevronRight
                                className="h-4 w-4 shrink-0 text-muted-foreground/75 transition-transform duration-150 group-hover:translate-x-0.5"
                                aria-hidden="true"
                              />
                            </button>
                          );
                        })
                      ) : (
                        <div className="px-4 py-8 text-center">
                          <p className="text-sm font-medium text-foreground">
                            Eşleşen ayar bulunamadı
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            “Tema”, “Türkçe ses”, “hız” veya “sıfırla” gibi bir
                            kelime deneyin.
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      {/* Contextual Active Deck Row (only when studying a deck) */}
                      {activeDeck && deckMeta ? (
                        <div className="overflow-hidden rounded-2xl border border-amber-500/35 bg-amber-500/[0.05] dark:border-amber-400/30 dark:bg-amber-400/[0.06]">
                          <button
                            type="button"
                            data-testid="settings-category-deck"
                            onClick={() => navigateToCategory("deck")}
                            className="group flex min-h-[64px] w-full items-center gap-3.5 px-3.5 py-3 text-left transition-colors hover:bg-amber-500/[0.06] active:scale-[0.99] touch-manipulation"
                          >
                            <span
                              className={cn(
                                "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                                CATEGORY_VISUALS.deck.iconBoxClass
                              )}
                            >
                              <Compass
                                className="h-5 w-5"
                                aria-hidden="true"
                              />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="truncate text-sm font-semibold text-foreground">
                                  Aktif Deste · {deckMeta.shortLabel}
                                </span>
                              </div>
                              <div className="mt-0.5 truncate text-xs text-muted-foreground">
                                {deckMeta.label} ·{" "}
                                {settings.order === "shuffle"
                                  ? "Karışık sıra"
                                  : "Sıralı akış"}
                              </div>
                            </div>
                            <ChevronRight
                              className="h-4.5 w-4.5 shrink-0 text-amber-700/80 transition-transform duration-150 group-hover:translate-x-0.5 dark:text-amber-300/80"
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                      ) : null}

                      {/* Main 5 Categorized Drill-Down Rows */}
                      <div className="overflow-hidden rounded-2xl border border-border/75 bg-background/55 divide-y divide-border/55">
                        {MAIN_SETTINGS_CATEGORY_ORDER.map((categoryId) => {
                          const meta = SETTINGS_CATEGORIES[categoryId];
                          const { Icon, iconBoxClass } =
                            CATEGORY_VISUALS[categoryId];
                          const summary = summaries[categoryId];
                          const highlightListening =
                            categoryId === "listening" &&
                            settings.listeningMode;

                          return (
                            <button
                              key={categoryId}
                              type="button"
                              data-testid={`settings-category-${categoryId}`}
                              onClick={() => navigateToCategory(categoryId)}
                              className="group flex min-h-[66px] w-full items-center gap-3.5 px-3.5 py-3 text-left transition-colors hover:bg-foreground/[0.03] active:bg-foreground/[0.055] touch-manipulation"
                            >
                              <span
                                className={cn(
                                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-150 group-hover:scale-[1.03]",
                                  iconBoxClass
                                )}
                              >
                                <Icon
                                  className="h-5 w-5"
                                  aria-hidden="true"
                                />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="truncate text-[15px] font-semibold tracking-tight text-foreground">
                                  {meta.title}
                                </div>
                                <div
                                  className={cn(
                                    "mt-0.5 truncate text-xs",
                                    highlightListening
                                      ? "font-medium text-emerald-700 dark:text-emerald-300"
                                      : "text-muted-foreground"
                                  )}
                                >
                                  {summary}
                                </div>
                              </div>
                              <ChevronRight
                                className="h-4.5 w-4.5 shrink-0 text-muted-foreground/70 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground"
                                aria-hidden="true"
                              />
                            </button>
                          );
                        })}
                      </div>

                      {/* Subtle attribution footer */}
                      <p className="pt-1 text-center text-[11px] text-muted-foreground/80">
                        CEFR-J v1.6 · Octanove C1/C2 (CC BY-SA 4.0) · %100
                        Çevrimdışı
                      </p>
                    </>
                  )}
                </div>
              ) : null}

              {/* ================= SUBPAGE: GENEL & GÖRÜNÜM ================= */}
              {currentRoute === "general" ? (
                <div
                  data-testid="settings-panel-general"
                  className="space-y-5"
                >
                  {/* Theme selector */}
                  <section className="space-y-2.5">
                    <h3 className="px-1 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                      Tema
                    </h3>
                    <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-border/75 bg-background/60 p-1.5">
                      {(
                        [
                          { id: "system", label: "Sistem", Icon: Monitor },
                          { id: "light", label: "Açık", Icon: Sun },
                          { id: "dark", label: "Koyu", Icon: Moon },
                        ] as const
                      ).map(({ id, label, Icon }) => {
                        const active = settings.theme === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            data-testid={`setting-theme-${id}`}
                            aria-pressed={active}
                            onClick={() => onUpdateSettings({ theme: id })}
                            className={cn(
                              "relative flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2 text-sm font-medium transition-colors touch-manipulation",
                              active
                                ? "text-foreground"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {active ? (
                              <m.span
                                layoutId="settings-theme-active-bg"
                                transition={SPRING_TAB}
                                className="absolute inset-0 rounded-xl border border-border bg-card shadow-xs"
                              />
                            ) : null}
                            <Icon
                              className="relative z-10 h-4 w-4 shrink-0"
                              aria-hidden="true"
                            />
                            <span className="relative z-10">{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Örnek cümle düzeni */}
                  <section className="space-y-2.5">
                    <div className="px-1">
                      <h3 className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                        Örnek cümle düzeni
                      </h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Arka yüzde birden fazla örnek cümlenin nasıl
                        gösterileceğini belirler.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-border/75 bg-background/60 p-1.5">
                      {(
                        [
                          {
                            id: "carousel",
                            label: "Yatay slayt",
                            testId: "setting-layout-carousel",
                          },
                          {
                            id: "list",
                            label: "Dikey liste",
                            testId: "setting-layout-list",
                          },
                        ] as const
                      ).map((opt) => {
                        const active = settings.exampleLayout === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            data-testid={opt.testId}
                            aria-pressed={active}
                            onClick={() =>
                              onUpdateSettings({ exampleLayout: opt.id })
                            }
                            className={cn(
                              "relative flex min-h-[44px] items-center justify-center rounded-xl px-3 text-sm font-medium transition-colors touch-manipulation",
                              active
                                ? "text-foreground"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {active ? (
                              <m.span
                                layoutId="settings-layout-active-bg"
                                transition={SPRING_TAB}
                                className="absolute inset-0 rounded-xl border border-border bg-card shadow-xs"
                              />
                            ) : null}
                            <span className="relative z-10">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Cümle okuma rehberi */}
                  <section className="space-y-2.5">
                    <div className="px-1">
                      <h3 className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                        Cümle okuma rehberi
                      </h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Örnek cümlede kelime türü ve sesli okuma takibi görünümü.
                      </p>
                    </div>
                    <div className="overflow-hidden rounded-2xl border border-border/75 bg-background/55 divide-y divide-border/55">
                      {(
                        [
                          {
                            id: "color-sync",
                            label: "Renkli + Takip",
                            desc: "Kalıp ve yapıları renklendir, okunan kelimeyi canlı takip et",
                            testId: "setting-reading-color-sync",
                          },
                          {
                            id: "sync-only",
                            label: "Yalnızca takip",
                            desc: "Sade metin görünümü, ses çalarken kelime takibi açık",
                            testId: "setting-reading-sync-only",
                          },
                          {
                            id: "off",
                            label: "Kapalı",
                            desc: "Yalın cümle metni (renk veya takip vurgusu yok)",
                            testId: "setting-reading-off",
                          },
                        ] as const
                      ).map((opt) => {
                        const active = settings.sentenceReadingMode === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            data-testid={opt.testId}
                            aria-pressed={active}
                            onClick={() =>
                              onUpdateSettings({
                                sentenceReadingMode: opt.id,
                              })
                            }
                            className={cn(
                              "flex min-h-[56px] w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors touch-manipulation",
                              active
                                ? "bg-amber-500/[0.09] dark:bg-amber-400/[0.1]"
                                : "hover:bg-foreground/[0.025]"
                            )}
                          >
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-foreground">
                                {opt.label}
                              </div>
                              <div className="mt-0.5 text-xs text-muted-foreground">
                                {opt.desc}
                              </div>
                            </div>
                            <span
                              aria-hidden="true"
                              className={cn(
                                "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                                active
                                  ? "border-amber-500 bg-amber-500"
                                  : "border-border"
                              )}
                            >
                              {active ? (
                                <span className="h-2 w-2 rounded-full bg-white" />
                              ) : null}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Dokunsal titreşim (Haptic feedback) */}
                  <section className="space-y-2.5">
                    <h3 className="px-1 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                      Dokunsal geri bildirim
                    </h3>
                    <div className="overflow-hidden rounded-2xl border border-border/75 bg-background/55">
                      <ToggleRow
                        label="Dokunsal titreşim"
                        description="Kart kaydırma, sekme geçişi ve alıştırmalarda hafif titreşim"
                        checked={settings.haptics}
                        testId="setting-haptics-toggle"
                        onChange={(next) => {
                          onUpdateSettings({ haptics: next });
                          if (next) {
                            triggerHaptic("tap", true);
                          }
                        }}
                      />
                    </div>
                  </section>
                </div>
              ) : null}

              {/* ================= SUBPAGE: ÇALIŞMA & KARTLAR ================= */}
              {currentRoute === "study" ? (
                <div
                  data-testid="settings-panel-study"
                  className="space-y-5"
                >
                  {/* Kart yönü */}
                  <section className="space-y-2.5">
                    <h3 className="px-1 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                      Kart yönü
                    </h3>
                    <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-border/75 bg-background/60 p-1.5">
                      {(
                        [
                          {
                            id: "en-tr",
                            label: "EN → TR",
                            testId: "setting-dir-en-tr",
                          },
                          {
                            id: "tr-en",
                            label: "TR → EN",
                            testId: "setting-dir-tr-en",
                          },
                        ] as const
                      ).map((opt) => {
                        const active = settings.direction === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            data-testid={opt.testId}
                            aria-pressed={active}
                            onClick={() =>
                              onUpdateSettings({ direction: opt.id })
                            }
                            className={cn(
                              "relative flex min-h-[44px] items-center justify-center rounded-xl px-3 text-sm font-medium transition-colors touch-manipulation",
                              active
                                ? "text-foreground"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {active ? (
                              <m.span
                                layoutId="settings-dir-active-bg"
                                transition={SPRING_TAB}
                                className="absolute inset-0 rounded-xl border border-border bg-card shadow-xs"
                              />
                            ) : null}
                            <span className="relative z-10">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Kart sırası */}
                  <section className="space-y-2.5">
                    <h3 className="px-1 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                      Kart sırası
                    </h3>
                    <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-border/75 bg-background/60 p-1.5">
                      {(
                        [
                          {
                            id: "sequential",
                            label: "Sıralı",
                            testId: "setting-order-sequential",
                          },
                          {
                            id: "shuffle",
                            label: "Karışık",
                            testId: "setting-order-shuffle",
                          },
                        ] as const
                      ).map((opt) => {
                        const active = settings.order === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            data-testid={opt.testId}
                            aria-pressed={active}
                            onClick={() => onUpdateSettings({ order: opt.id })}
                            className={cn(
                              "relative flex min-h-[44px] items-center justify-center rounded-xl px-3 text-sm font-medium transition-colors touch-manipulation",
                              active
                                ? "text-foreground"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {active ? (
                              <m.span
                                layoutId="settings-order-active-bg"
                                transition={SPRING_TAB}
                                className="absolute inset-0 rounded-xl border border-border bg-card shadow-xs"
                              />
                            ) : null}
                            <span className="relative z-10">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Kart davranış anahtarları */}
                  <section className="space-y-2.5">
                    <h3 className="px-1 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                      Kart akışı
                    </h3>
                    <div className="overflow-hidden rounded-2xl border border-border/75 bg-background/55 divide-y divide-border/55">
                      <ToggleRow
                        label="Anlamı hemen göster"
                        description="Kart açıldığında Türkçe anlamı dokunmadan doğrudan göster"
                        checked={settings.revealImmediate}
                        onChange={(checked) =>
                          onUpdateSettings({
                            revealImmediate: checked,
                          })
                        }
                        testId="setting-reveal-immediate"
                      />
                      <ToggleRow
                        label="Bildiklerimi atla"
                        description="Bildiğim olarak işaretlenen kelimeleri destede gizle"
                        checked={settings.skipKnown}
                        onChange={(checked) =>
                          onUpdateSettings({ skipKnown: checked })
                        }
                        testId="setting-skip-known"
                      />
                    </div>
                  </section>
                </div>
              ) : null}

              {/* ================= SUBPAGE: SES & TELAFFUZ ================= */}
              {currentRoute === "audio" ? (
                <div
                  data-testid="settings-panel-audio"
                  className="space-y-5"
                >
                  {/* Ses motoru */}
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 px-1">
                      <h3 className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                        Ses motoru
                      </h3>
                      {!isOnline ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                          <WifiOff
                            className="h-3 w-3 shrink-0"
                            aria-hidden="true"
                          />
                          Çevrimdışı
                        </span>
                      ) : null}
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-border/75 bg-background/60 p-1.5">
                      {TTS_ENGINES.map((engine) => {
                        const active = activeEngine === engine.id;
                        const disabled =
                          engine.id === "local-neural" && !localNeuralSupported;
                        return (
                          <button
                            key={engine.id}
                            type="button"
                            disabled={disabled}
                            data-testid={`setting-tts-engine-${engine.id}`}
                            aria-pressed={active}
                            onClick={() => handleEngineChange(engine.id)}
                            className={cn(
                              "relative flex min-h-[54px] flex-col items-start justify-center rounded-xl px-3 py-2 text-left transition-colors touch-manipulation",
                              disabled && "cursor-not-allowed opacity-45",
                              active
                                ? "text-foreground"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {active ? (
                              <m.span
                                layoutId="settings-tts-engine-active-bg"
                                transition={SPRING_TAB}
                                className="absolute inset-0 rounded-xl border border-border bg-card shadow-xs"
                              />
                            ) : null}
                            <span className="relative z-10 text-xs font-semibold leading-tight text-foreground">
                              {engine.label}
                            </span>
                            <span className="relative z-10 mt-0.5 text-[11px] leading-tight text-muted-foreground">
                              {engine.id === "local-neural"
                                ? "İndir & çevrimdışı"
                                : "Tarayıcı / OS"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Nöral Ses Yöneticisi veya Cihaz Sesi Seçici */}
                  <section ref={voiceManagerAnchorRef} className="space-y-2">
                    {isLocalNeuralEngine ? (
                      <VoiceManager
                        activeTab={voiceManagerTab}
                        onTabChange={setVoiceManagerTab}
                        activeEnglishVoice={settings.ttsVoice}
                        activeTurkishVoice={settings.ttsTurkishVoice}
                        accent={settings.accent}
                        storedVoices={storedLocalVoices}
                        onStoredVoicesChange={setStoredLocalVoices}
                        onSelectEnglishVoice={(voiceId, accent) => {
                          onUpdateSettings({
                            ttsEngine: "local-neural",
                            ttsVoice: voiceId,
                            accent,
                          });
                        }}
                        onSelectTurkishVoice={(voiceId) => {
                          onUpdateSettings({
                            ttsTurkishVoice: voiceId,
                          });
                        }}
                        isOnline={isOnline}
                        isSupported={localNeuralSupported}
                      />
                    ) : (
                      <div className="space-y-2.5 rounded-2xl border border-border/75 bg-background/55 p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="tts-voice-select"
                            className="text-xs font-medium text-muted-foreground"
                          >
                            Cihaz sesi ({settings.accent})
                          </label>
                          <span className="text-[11px] text-muted-foreground">
                            {browserVoices.length > 0
                              ? `${browserVoices.length} ses`
                              : "Sistem varsayılanı"}
                          </span>
                        </div>
                        <button
                          id="tts-voice-select"
                          type="button"
                          data-testid="setting-tts-voice"
                          onClick={() => {
                            triggerHaptic("tap", settings.haptics);
                            setVoicePickerOpen(true);
                          }}
                          className="glass-control flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3 text-left text-sm text-foreground transition-colors active:scale-[0.99]"
                        >
                          <span className="min-w-0 flex-1 truncate">
                            {effectiveBrowserVoice === "auto"
                              ? "Otomatik (en doğal cihaz sesi)"
                              : (() => {
                                  const match = browserVoices.find(
                                    (v) => v.name === effectiveBrowserVoice
                                  );
                                  return match
                                    ? `${match.name} (${match.lang})`
                                    : effectiveBrowserVoice;
                                })()}
                          </span>
                          <ChevronDown
                            className="h-4 w-4 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                        </button>
                        <button
                          type="button"
                          data-testid="setting-tts-preview-btn"
                          onClick={handleBrowserPreview}
                          className={cn(
                            "flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border px-3 text-sm font-medium transition-colors active:scale-[0.985]",
                            browserPreviewState !== "idle"
                              ? "border-amber-500/60 bg-amber-500/15 text-foreground"
                              : "border-border/80 bg-foreground/[0.04] text-foreground hover:bg-foreground/[0.08]"
                          )}
                        >
                          {browserPreviewState === "loading" ? (
                            <Loader2
                              className="h-4 w-4 animate-spin"
                              aria-hidden="true"
                            />
                          ) : browserPreviewState === "playing" ? (
                            <Square
                              className="h-3.5 w-3.5 fill-current"
                              aria-hidden="true"
                            />
                          ) : (
                            <Volume2 className="h-4 w-4" aria-hidden="true" />
                          )}
                          <span>
                            {browserPreviewState === "loading"
                              ? "Hazırlanıyor..."
                              : browserPreviewState === "playing"
                                ? "Durdur"
                                : "Sesi dene"}
                          </span>
                        </button>
                      </div>
                    )}
                  </section>

                  {/* Aksan + Dinleme Hızı */}
                  <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <h3 className="px-1 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                        Aksan
                      </h3>
                      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-border/75 bg-background/60 p-1.5">
                        {(
                          [
                            { id: "en-US", label: "US" },
                            { id: "en-GB", label: "UK" },
                          ] as const
                        ).map((opt) => {
                          const active = settings.accent === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              data-testid={`setting-accent-${opt.id}`}
                              aria-pressed={active}
                              onClick={() => handleAccentChange(opt.id)}
                              className={cn(
                                "relative flex min-h-[42px] items-center justify-center rounded-xl px-3 text-sm font-medium transition-colors touch-manipulation",
                                active
                                  ? "text-foreground"
                                  : "text-muted-foreground hover:text-foreground"
                              )}
                            >
                              {active ? (
                                <m.span
                                  layoutId="settings-accent-active-bg"
                                  transition={SPRING_TAB}
                                  className="absolute inset-0 rounded-xl border border-border bg-card shadow-xs"
                                />
                              ) : null}
                              <span className="relative z-10">{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h3 className="px-1 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                        Dinleme hızı
                      </h3>
                      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-border/75 bg-background/60 p-1.5">
                        {(
                          [
                            { value: 0.75, label: "0.75×" },
                            { value: 1, label: "1×" },
                          ] as const
                        ).map((opt) => {
                          const active =
                            Math.abs(settings.rate - opt.value) < 0.05;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              aria-pressed={active}
                              onClick={() =>
                                onUpdateSettings({ rate: opt.value })
                              }
                              className={cn(
                                "relative flex min-h-[42px] items-center justify-center rounded-xl px-3 font-mono text-sm font-medium tabular-nums transition-colors touch-manipulation",
                                active
                                  ? "text-foreground"
                                  : "text-muted-foreground hover:text-foreground"
                              )}
                            >
                              {active ? (
                                <m.span
                                  layoutId="settings-rate-active-bg"
                                  transition={SPRING_TAB}
                                  className="absolute inset-0 rounded-xl border border-border bg-card shadow-xs"
                                />
                              ) : null}
                              <span className="relative z-10">{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </section>

                  {/* Otomatik seslendir */}
                  <section className="overflow-hidden rounded-2xl border border-border/75 bg-background/55">
                    <ToggleRow
                      label="Otomatik seslendir"
                      description="Yeni kart açıldığında İngilizce kelimeyi otomatik oku"
                      checked={settings.autoSpeak}
                      onChange={(checked) =>
                        onUpdateSettings({ autoSpeak: checked })
                      }
                      testId="setting-auto-speak"
                    />
                  </section>
                </div>
              ) : null}

              {/* ================= SUBPAGE: DİNLEME MODU ================= */}
              {currentRoute === "listening" ? (
                <div
                  data-testid="settings-panel-listening"
                  className="space-y-4"
                >
                  {/* Ana dinleme modu anahtarı */}
                  <section className="overflow-hidden rounded-2xl border border-border/75 bg-background/55">
                    <ToggleRow
                      label="Dinleme modu"
                      description="Kartlar eller serbest otomatik seslendirilir ve sıradaki karta geçer"
                      checked={settings.listeningMode}
                      onChange={(checked) =>
                        onUpdateSettings({ listeningMode: checked })
                      }
                      testId="setting-listening-mode"
                    />
                  </section>

                  {/* Dinleme detay ayarları */}
                  <AnimatePresence initial={false}>
                    {settings.listeningMode ? (
                      <m.div
                        key="listening-options-panel"
                        data-testid="setting-listening-options"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                        className="space-y-4"
                      >
                        {/* Bekleme süresi */}
                        <section className="space-y-2">
                          <div className="px-1">
                            <h3 className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                              Anlam öncesi bekleme
                            </h3>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              İngilizce kelimeden sonra hatırlamak için
                              beklenecek süre.
                            </p>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-border/75 bg-background/60 p-1.5">
                            {([2, 3, 4] as const).map((sec) => {
                              const active = settings.listeningPauseSec === sec;
                              return (
                                <button
                                  key={sec}
                                  type="button"
                                  data-testid={`setting-pause-${sec}`}
                                  aria-pressed={active}
                                  onClick={() =>
                                    onUpdateSettings({
                                      listeningPauseSec: sec,
                                    })
                                  }
                                  className={cn(
                                    "relative flex min-h-[42px] items-center justify-center rounded-xl font-mono text-sm font-medium tabular-nums transition-colors touch-manipulation",
                                    active
                                      ? "text-foreground"
                                      : "text-muted-foreground hover:text-foreground"
                                  )}
                                >
                                  {active ? (
                                    <m.span
                                      layoutId="settings-pause-active-bg"
                                      transition={SPRING_TAB}
                                      className="absolute inset-0 rounded-xl border border-border bg-card shadow-xs"
                                    />
                                  ) : null}
                                  <span className="relative z-10">
                                    {sec} sn
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </section>

                        {/* Okunacak adımlar */}
                        <section className="overflow-hidden rounded-2xl border border-border/75 bg-background/55 divide-y divide-border/55">
                          <ToggleRow
                            label="Türkçe anlamı seslendir"
                            description="Bekleme sonrası Türkçe karşılığı sesli oku"
                            checked={settings.listeningSpeakTurkish}
                            onChange={(checked) =>
                              onUpdateSettings({
                                listeningSpeakTurkish: checked,
                              })
                            }
                            testId="setting-listening-turkish"
                          />
                          <ToggleRow
                            label="Örnek cümleyi oku"
                            description="İlk örnek cümleyi İngilizce olarak seslendir"
                            checked={settings.listeningSpeakExample}
                            onChange={(checked) =>
                              onUpdateSettings({
                                listeningSpeakExample: checked,
                              })
                            }
                            testId="setting-listening-example"
                          />
                        </section>

                        {/* Türkçe ses köprüsü -> Ses & Telaffuz (TR sekmesi) */}
                        {settings.listeningSpeakTurkish ? (
                          <section className="overflow-hidden rounded-2xl border border-border/75 bg-background/55">
                            <div className="flex items-center justify-between gap-3 px-3.5 py-3">
                              <div className="min-w-0">
                                <div className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                                  Türkçe ses
                                </div>
                                <div
                                  data-testid="listening-tr-voice-label"
                                  className="mt-0.5 truncate text-xs font-medium text-foreground"
                                >
                                  {trStatusText}
                                </div>
                              </div>
                              {localNeuralSupported ? (
                                <button
                                  type="button"
                                  data-testid="listening-manage-tr-voices-btn"
                                  onClick={() => {
                                    if (!isLocalNeuralEngine) {
                                      handleEngineChange("local-neural");
                                    }
                                    navigateToCategory("audio", {
                                      voiceTab: "tr",
                                    });
                                  }}
                                  className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl border border-amber-500/45 bg-amber-500/12 px-3 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-500/20 active:scale-[0.97] dark:border-amber-400/40 dark:bg-amber-400/14 dark:text-amber-200"
                                >
                                  <span>
                                    {usingTrNeuralInListening
                                      ? "Değiştir"
                                      : activeTrNeuralMeta
                                        ? "AI sesine geç"
                                        : "AI sesi indir"}
                                  </span>
                                  <ChevronRight
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                </button>
                              ) : null}
                            </div>
                          </section>
                        ) : null}
                      </m.div>
                    ) : (
                      <p className="px-1 text-xs leading-relaxed text-muted-foreground">
                        Dinleme modunu açtığınızda çalışma ekranında kartlar
                        otomatik olarak sırayla okunur; yürürken veya ekrana
                        bakmadan kelime tekrar edebilirsiniz.
                      </p>
                    )}
                  </AnimatePresence>
                </div>
              ) : null}

              {/* ================= SUBPAGE: AKTİF DESTE ================= */}
              {currentRoute === "deck" && activeDeck && deckMeta ? (
                <div data-testid="settings-panel-deck" className="space-y-4">
                  <div className="rounded-2xl border border-border/75 bg-background/55 px-3.5 py-3">
                    <div className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                      Şu an çalışılan deste
                    </div>
                    <div className="mt-1 text-base font-semibold text-foreground">
                      {deckMeta.shortLabel} — {deckMeta.label}
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {settings.order === "shuffle"
                        ? "Karışık kart sırası aktif"
                        : "Sıralı kart akışı aktif"}
                    </div>
                  </div>

                  {deckSections.length > 0 ? (
                    <section className="space-y-2.5 rounded-2xl border border-border/75 bg-background/55 p-3.5">
                      <div className="block text-sm font-medium text-foreground">
                        {isCefrDeck ? "Harfe atla" : "Bölüme atla"}
                      </div>
                      {isCefrDeck ? (
                        <div
                          data-testid="setting-section-jump"
                          className="grid grid-cols-6 gap-1.5"
                        >
                          {deckSections.map((sec) => (
                            <button
                              key={sec}
                              type="button"
                              data-testid={`section-jump-letter-${sec}`}
                              onClick={() => {
                                triggerHaptic("tap", settings.haptics);
                                onJumpToSection(sec);
                                onClose();
                              }}
                              className="glass-control flex min-h-[42px] items-center justify-center rounded-xl text-sm font-semibold text-foreground transition-colors hover:border-amber-500/50 hover:bg-amber-500/10 active:scale-[0.95] touch-manipulation"
                            >
                              {sec}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <button
                          id="deck-section-select"
                          type="button"
                          data-testid="setting-section-jump"
                          onClick={() => {
                            triggerHaptic("tap", settings.haptics);
                            setSectionPickerOpen(true);
                          }}
                          className="glass-control flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3 text-left text-sm text-foreground transition-colors active:scale-[0.99]"
                        >
                          <span className="truncate text-muted-foreground">
                            Bölüm seçin...
                          </span>
                          <ChevronDown
                            className="h-4 w-4 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                        </button>
                      )}
                      {settings.order === "shuffle" ? (
                        <p className="text-xs text-muted-foreground">
                          Bölüm seçildiğinde sıralı moda geçilir.
                        </p>
                      ) : null}
                    </section>
                  ) : null}

                  <button
                    type="button"
                    data-testid="setting-restart-deck"
                    onClick={() => {
                      onRestartDeck();
                      onClose();
                    }}
                    className="glass-control flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-4 text-sm font-medium text-foreground active:scale-[0.985]"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {settings.order === "shuffle"
                        ? "Desteyi yeniden karıştır"
                        : "Bu destede baştan başla"}
                    </span>
                  </button>
                </div>
              ) : null}

              {/* ================= SUBPAGE: İLERLEME & VERİ ================= */}
              {currentRoute === "data" ? (
                <div
                  data-testid="setting-offline-section"
                  className="space-y-4"
                >
                  {/* Yerel öğrenme özeti (gerçek cihaz verisi) */}
                  <section className="space-y-3 rounded-2xl border border-border/75 bg-background/55 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                        Yerel öğrenme profili
                      </h3>
                      <span className="text-[11px] text-muted-foreground">
                        Yalnızca bu cihazda saklanır
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="rounded-xl border border-border/60 bg-background/70 px-3 py-2.5">
                        <div className="text-[11px] text-muted-foreground">
                          Bildiğim
                        </div>
                        <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                          {progressStats.knownCount.toLocaleString("tr-TR")}
                        </div>
                      </div>
                      <div className="rounded-xl border border-border/60 bg-background/70 px-3 py-2.5">
                        <div className="text-[11px] text-muted-foreground">
                          Tekrar
                        </div>
                        <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-rose-700 dark:text-rose-300">
                          {progressStats.unknownCount.toLocaleString("tr-TR")}
                        </div>
                      </div>
                      <div className="rounded-xl border border-border/60 bg-background/70 px-3 py-2.5">
                        <div className="text-[11px] text-muted-foreground">
                          Toplam
                        </div>
                        <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-foreground">
                          {totalLexiconCount.toLocaleString("tr-TR")}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-foreground/[0.08]">
                        <div
                          className="h-full rounded-full bg-emerald-600 transition-[width] duration-300 dark:bg-emerald-400"
                          style={{
                            width: `${Math.min(
                              100,
                              totalLexiconCount > 0
                                ? (progressStats.knownCount /
                                    totalLexiconCount) *
                                    100
                                : 0
                            ).toFixed(1)}%`,
                          }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>
                          Çalışılan:{" "}
                          {progressStats.reviewedCount.toLocaleString("tr-TR")}
                        </span>
                        <span className="font-mono tabular-nums">
                          %
                          {totalLexiconCount > 0
                            ? (
                                (progressStats.knownCount / totalLexiconCount) *
                                100
                              ).toFixed(1)
                            : "0.0"}
                        </span>
                      </div>
                    </div>

                    {/* Gramer & Duy ve Seç canlı özet */}
                    <div className="grid grid-cols-2 gap-2 border-t border-border/55 pt-3">
                      <div className="rounded-xl border border-border/60 bg-background/70 px-3 py-2.5">
                        <div className="text-[11px] text-muted-foreground">
                          Gramer
                        </div>
                        <div
                          data-testid="setting-grammar-summary-stat"
                          className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-foreground"
                        >
                          {grammarStats.completedUnits} /{" "}
                          {grammarStats.totalUnits} ünite
                        </div>
                        <div className="mt-0.5 text-[11px] text-muted-foreground">
                          {grammarStats.solvedExercises} alıştırma
                          {grammarStats.mistakeCount > 0
                            ? ` · ${grammarStats.mistakeCount} tekrar`
                            : ""}
                        </div>
                      </div>
                      <div className="rounded-xl border border-border/60 bg-background/70 px-3 py-2.5">
                        <div className="text-[11px] text-muted-foreground">
                          Duy ve Seç
                        </div>
                        <div
                          data-testid="setting-audio-quiz-summary-stat"
                          className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-foreground"
                        >
                          {audioQuizStats.totalAnswered.toLocaleString("tr-TR")}{" "}
                          soru
                        </div>
                        <div className="mt-0.5 text-[11px] text-muted-foreground">
                          {audioQuizStats.totalAnswered > 0
                            ? `En iyi seri ${audioQuizStats.bestStreak}`
                            : "Henüz tur yok"}
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Bölüm bazlı ilerleme sıfırlama */}
                  <section className="space-y-2.5">
                    <div className="flex items-baseline justify-between gap-2 px-1">
                      <h3 className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                        İlerlemeyi sıfırla
                      </h3>
                      <span className="text-[11px] text-muted-foreground">
                        Bölüm bazlı
                      </span>
                    </div>

                    <div className="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border/75 bg-background/55">
                      {(
                        [
                          {
                            id: "cards" as const,
                            title: "Kartlar ve sözlük",
                            subtitle:
                              progressStats.reviewedCount > 0
                                ? `${progressStats.knownCount.toLocaleString("tr-TR")} bildiğim · ${progressStats.unknownCount.toLocaleString("tr-TR")} tekrar`
                                : hasCardCursorProgress
                                  ? "Kayıtlı deste konumları var"
                                  : "Henüz ilerleme yok",
                            confirmText:
                              "Yalnızca kart işaretlemeleri ve deste konumları silinir. Gramer ve Duy ve Seç verileri korunur.",
                            hasData: hasCardProgress,
                            Icon: Layers,
                            triggerTestId: "setting-reset-cards",
                            confirmTestId: "setting-reset-cards-confirm",
                            onConfirm: () => {
                              triggerHaptic("error", settings.haptics);
                              onResetCards?.();
                              setConfirmResetTarget(null);
                            },
                          },
                          {
                            id: "grammar" as const,
                            title: "Gramer yol haritası",
                            subtitle: hasGrammarProgress
                              ? grammarStats.completedUnits === 0 &&
                                grammarStats.solvedExercises === 0 &&
                                grammarStats.mistakeCount === 0 &&
                                grammarStats.readUnits === 0 &&
                                (grammarLabStats.totalCompleted > 0 ||
                                  grammarLabStats.activeSrsCount > 0 ||
                                  interactiveLabsCounts.total > 0)
                                ? `${grammarLabStats.totalCompleted + interactiveLabsCounts.total} atölye/lab · ${grammarLabStats.activeSrsCount} SRS kayıt`
                                : grammarStats.completedUnits === 0 &&
                                    grammarStats.solvedExercises === 0 &&
                                    grammarStats.mistakeCount === 0 &&
                                    grammarStats.readUnits > 0
                                  ? `${grammarStats.readUnits} ders okundu`
                                  : `${grammarStats.completedUnits}/${grammarStats.totalUnits} ünite · ${grammarStats.solvedExercises} alıştırma${
                                      grammarLabStats.totalCompleted +
                                        interactiveLabsCounts.total >
                                        0 || grammarLabStats.activeSrsCount > 0
                                        ? ` · ${grammarLabStats.totalCompleted + interactiveLabsCounts.total} atölye/lab`
                                        : grammarStats.mistakeCount > 0
                                          ? ` · ${grammarStats.mistakeCount} zayıf`
                                          : ""
                                    }`
                              : "Henüz ilerleme yok",
                            confirmText:
                              "Yol Haritası üniteleri, Ustalık Atölyesi, İnteraktif Laboratuvarlar ve Kişisel Hata Defteri (SRS) sıfırlanır. Kartlar korunur.",
                            hasData: hasGrammarProgress,
                            Icon: GraduationCap,
                            triggerTestId: "setting-reset-grammar",
                            confirmTestId: "setting-reset-grammar-confirm",
                            onConfirm: () => {
                              triggerHaptic("error", settings.haptics);
                              onResetGrammar?.();
                              setConfirmResetTarget(null);
                            },
                          },
                          {
                            id: "audio-quiz" as const,
                            title: "Duy ve Seç",
                            subtitle: hasAudioQuizProgress
                              ? [
                                  audioQuizStats.totalAnswered > 0
                                    ? `${audioQuizStats.totalAnswered.toLocaleString("tr-TR")} kelime sorusu`
                                    : null,
                                  listeningStats.answeredCount > 0
                                    ? `${listeningStats.masteredCount}/${listeningStats.totalPassages} Dinle ve Anla`
                                    : null,
                                  audioQuizStats.bestStreak > 0
                                    ? `seri ${audioQuizStats.bestStreak}`
                                    : null,
                                ]
                                  .filter(Boolean)
                                  .join(" · ")
                              : "Henüz istatistik yok",
                            confirmText:
                              "Duy ve Seç kelime istatistikleri ve Dinle ve Anla parça ilerlemesi sıfırlanır. Kart ve gramer ilerlemesi korunur.",
                            hasData: hasAudioQuizProgress,
                            Icon: Headphones,
                            triggerTestId: "setting-reset-audio-quiz",
                            confirmTestId: "setting-reset-audio-quiz-confirm",
                            onConfirm: () => {
                              triggerHaptic("error", settings.haptics);
                              onResetAudioQuiz?.();
                              setConfirmResetTarget(null);
                            },
                          },
                        ] as const
                      ).map((row) => {
                        const isConfirming = confirmResetTarget === row.id;
                        const RowIcon = row.Icon;
                        return (
                          <div key={row.id} className="px-3.5 py-3">
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex min-w-0 items-center gap-3">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-foreground/80">
                                  <RowIcon
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                  />
                                </span>
                                <div className="min-w-0">
                                  <div className="truncate text-sm font-medium text-foreground">
                                    {row.title}
                                  </div>
                                  <div className="mt-0.5 truncate text-xs text-muted-foreground">
                                    {row.subtitle}
                                  </div>
                                </div>
                              </div>

                              {row.hasData ? (
                                !isConfirming ? (
                                  <button
                                    type="button"
                                    data-testid={row.triggerTestId}
                                    aria-label={`${row.title} ilerlemesini sıfırla`}
                                    aria-expanded={false}
                                    onClick={() => {
                                      triggerHaptic("tap", settings.haptics);
                                      setConfirmResetTarget(row.id);
                                    }}
                                    className="inline-flex min-h-[38px] shrink-0 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/[0.06] px-3 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-500/12 active:scale-[0.97] dark:border-rose-400/30 dark:text-rose-300 dark:hover:bg-rose-500/16 touch-manipulation"
                                  >
                                    Sıfırla
                                  </button>
                                ) : null
                              ) : (
                                <span
                                  data-testid={`${row.triggerTestId}-empty`}
                                  className="inline-flex min-h-[38px] shrink-0 items-center px-2.5 text-xs font-medium text-muted-foreground/70"
                                >
                                  Temiz
                                </span>
                              )}
                            </div>

                            <AnimatePresence initial={false}>
                              {isConfirming ? (
                                <m.div
                                  key={`${row.id}-confirm`}
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: "auto" }}
                                  exit={{ opacity: 0, height: 0 }}
                                  transition={{
                                    duration: 0.18,
                                    ease: EASE_OUT_EXPO,
                                  }}
                                  className="overflow-hidden"
                                >
                                  <div className="mt-3 space-y-2.5 rounded-xl border border-rose-500/35 bg-rose-500/[0.06] p-3">
                                    <p className="text-xs leading-relaxed text-muted-foreground">
                                      {row.confirmText}
                                    </p>
                                    <div className="flex gap-2">
                                      <button
                                        type="button"
                                        data-testid={row.confirmTestId}
                                        onClick={row.onConfirm}
                                        className="flex min-h-[42px] flex-1 items-center justify-center rounded-xl bg-rose-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-rose-700 active:scale-[0.985]"
                                      >
                                        Evet, sıfırla
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setConfirmResetTarget(null)
                                        }
                                        className="glass-control flex min-h-[42px] flex-1 items-center justify-center rounded-xl px-3 text-xs font-medium text-foreground"
                                      >
                                        Vazgeç
                                      </button>
                                    </div>
                                  </div>
                                </m.div>
                              ) : null}
                            </AnimatePresence>
                          </div>
                        );
                      })}
                    </div>

                    {/* Tüm ilerlemeyi tek seferde sıfırla (iki adımlı onay) */}
                    <AnimatePresence mode="wait" initial={false}>
                      {confirmResetTarget !== "all" ? (
                        <m.button
                          key="reset-trigger"
                          type="button"
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                          data-testid="setting-reset-all"
                          onClick={() => {
                            triggerHaptic("tap", settings.haptics);
                            setConfirmResetTarget("all");
                          }}
                          className="flex min-h-[48px] w-full items-center justify-center rounded-2xl border border-rose-500/35 bg-rose-500/[0.06] px-4 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-500/14 active:scale-[0.985] dark:border-rose-400/35 dark:text-rose-300 dark:hover:bg-rose-500/18"
                        >
                          Tüm ilerlemeyi sıfırla
                        </m.button>
                      ) : (
                        <m.div
                          key="reset-confirm-box"
                          initial={{ opacity: 0, y: 6, scale: 0.985 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -4, scale: 0.985 }}
                          transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                          className="space-y-2.5 rounded-2xl border border-rose-500/40 bg-rose-500/[0.06] p-3.5"
                        >
                          <p className="text-xs leading-relaxed text-muted-foreground">
                            Kartlar, gramer yol haritası ve Duy ve Seç
                            ilerlemesinin tamamı silinecek. Emin misiniz?
                          </p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              data-testid="setting-reset-confirm"
                              onClick={() => {
                                triggerHaptic("error", settings.haptics);
                                onResetAll();
                                setConfirmResetTarget(null);
                                onClose();
                              }}
                              className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-rose-600 px-3 text-sm font-medium text-white transition-colors hover:bg-rose-700"
                            >
                              Evet, tümünü sıfırla
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmResetTarget(null)}
                              className="glass-control flex min-h-[44px] flex-1 items-center justify-center rounded-xl px-3 text-sm font-medium text-foreground"
                            >
                              Vazgeç
                            </button>
                          </div>
                        </m.div>
                      )}
                    </AnimatePresence>
                  </section>

                  {/* Çevrimdışı depolama & ses önbelleği */}
                  <section className="space-y-2.5 rounded-2xl border border-border/75 bg-background/55 px-3.5 py-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                        <HardDrive
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Sözlük verisi</span>
                      </span>
                      <span className="font-medium text-emerald-700 dark:text-emerald-300">
                        {lexiconOfflineReady
                          ? `${totalLexiconCount.toLocaleString("tr-TR")} kayıt cihazda hazır`
                          : "Önbelleğe alınıyor"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-border/55 pt-2.5">
                      <span className="text-muted-foreground">
                        İndirilen nöral sesler
                      </span>
                      <button
                        type="button"
                        onClick={() => navigateToCategory("audio")}
                        className="inline-flex items-center gap-1 font-medium text-foreground transition-colors hover:opacity-80"
                      >
                        <span className="font-mono tabular-nums">
                          {storedLocalVoices.length} ses
                        </span>
                        <span>· Yönet</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-border/55 pt-2.5">
                      <span className="text-muted-foreground">
                        Dinlenen ses önbelleği
                      </span>
                      <span className="font-mono tabular-nums text-foreground">
                        {audioCacheStats.count} kayıt
                        {audioCacheStats.bytes > 0
                          ? ` · ${(audioCacheStats.bytes / (1024 * 1024)).toFixed(1)} MB`
                          : ""}
                      </span>
                    </div>

                    {audioCacheStats.count > 0 ? (
                      <button
                        type="button"
                        data-testid="setting-clear-audio-cache"
                        onClick={() => {
                          void handleClearAudioCache();
                        }}
                        className="mt-1 inline-flex min-h-[40px] w-full items-center justify-center rounded-xl border border-border/80 bg-foreground/[0.04] px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-foreground/[0.08] hover:text-foreground"
                      >
                        Ses önbelleğini temizle
                      </button>
                    ) : null}
                  </section>

                  {/* Uygulama kurulumu (PWA) */}
                  <PWAInstallButton variant="full" />

                  <p className="pt-1 text-center text-[11px] text-muted-foreground/80">
                    CEFR-J v1.6 ve Octanove C1/C2 (CC BY-SA 4.0)
                  </p>
                </div>
              ) : null}
          </m.div>
        </div>

      {typeof document !== "undefined"
        ? createPortal(
            <>
              <SectionPickerSheet
                open={voicePickerOpen}
                title={`Cihaz sesi (${settings.accent})`}
                subtitle="Tarayıcının yerleşik ses motoru"
                selectedValue={effectiveBrowserVoice}
                layout="list"
                hapticsEnabled={settings.haptics}
                testId="voice-picker-sheet"
                options={
                  [
                    {
                      value: "auto",
                      label: "Otomatik (en doğal cihaz sesi)",
                      subtitle: "Cihazdaki en kaliteli sesi seçer",
                    },
                    ...browserVoices.map((v) => ({
                      value: v.name,
                      label: v.name,
                      subtitle: v.lang,
                    })),
                  ] satisfies SectionPickerOption[]
                }
                onSelect={(val) => {
                  stopSpeech();
                  setBrowserPreviewState("idle");
                  onUpdateSettings({ ttsVoice: val });
                }}
                onClose={() => setVoicePickerOpen(false)}
              />

              {!isCefrDeck && deckSections.length > 0 ? (
                <SectionPickerSheet
                  open={sectionPickerOpen}
                  title="Bölüme atla"
                  subtitle={
                    deckMeta
                      ? `${deckMeta.shortLabel} — ${deckMeta.label}`
                      : undefined
                  }
                  selectedValue=""
                  layout="list"
                  hapticsEnabled={settings.haptics}
                  testId="deck-section-picker-sheet"
                  options={deckSections.map((sec) => ({
                    value: sec,
                    label: sec,
                  }))}
                  onSelect={(sec) => {
                    onJumpToSection(sec);
                    onClose();
                  }}
                  onClose={() => setSectionPickerOpen(false)}
                />
              ) : null}
            </>,
            document.body
          )
        : null}
    </>
  );
});
