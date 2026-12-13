"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  AnimatePresence,
  domMax,
  LazyMotion,
  m,
  MotionConfig,
} from "motion/react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  findSectionStartCursor,
  isDeckId,
  nextShuffleSeed,
} from "@/lib/ingilizce/deck";
import {
  getExerciseById,
  getGrammarUnitById,
} from "@/lib/ingilizce/grammar-curriculum";
import { inferErrorCategoryFromUnitId } from "@/lib/ingilizce/grammar-lab-srs";
import { useGrammarLabStore } from "@/lib/ingilizce/grammar-lab-storage";
import { useGrammarStore } from "@/lib/ingilizce/grammar-storage";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import { loadLexiconBundle } from "@/lib/ingilizce/lexicon-loader";
import {
  SCREEN_TRANSITION,
  SCREEN_VARIANTS,
} from "@/lib/ingilizce/motion-presets";
import {
  advanceEntryPhase,
  DEFAULT_PORTAL_ORIGIN,
  type AppEntryPhase,
  type PortalOrigin,
} from "@/lib/ingilizce/portal-transition";
import {
  resolveMobileBottomNavTab,
  shouldShowMobileBottomNav,
  type MobileBottomTabId,
} from "@/lib/ingilizce/resume-deck";
import { listStoredLocalNeuralVoices } from "@/lib/ingilizce/local-neural-tts";
import { discardPiperWorker, preparePiperWorker } from "@/lib/ingilizce/piper-worker-client";
import { configureSpeechPreferences, stopSpeech } from "@/lib/ingilizce/speech";
import { useEnglishStore } from "@/lib/ingilizce/storage";
import {
  applyThemeToDocument,
  resolveEffectiveTheme,
  subscribeSystemTheme,
  type ResolvedTheme,
} from "@/lib/ingilizce/theme";
import { shouldShowWelcomeIntro } from "@/lib/ingilizce/welcome-stack";
import {
  resetAudioQuizStats,
  type AudioQuizDifficulty,
  type AudioQuizLength,
} from "@/lib/ingilizce/audio-quiz";
import type {
  CardDirection,
  DeckId,
  DeckOrder,
  EnglishSettings,
  LexiconBundle,
  MasteryStatus,
} from "@/lib/ingilizce/types";
import { AudioQuizScreen } from "./audio-quiz-screen";
import { DeckList, type HomeStudyMode } from "./deck-list";
import { FreshStartLoader } from "./fresh-start-loader";
import { GrammarLessonScreen } from "./grammar-lesson-screen";
import { GrammarRoadmapScreen } from "./grammar-roadmap-screen";
import { MobileBottomNav } from "./mobile-bottom-nav";
import { OfflineBanner } from "./pwa-controls";
import { SettingsSheet } from "./settings-sheet";
import { ShopifyPortalTransition } from "./shopify-portal-transition";
import { StudyScreen } from "./study-screen";
import { WelcomeStackReveal } from "./welcome-stack-reveal";
import { WordList } from "./word-list";
import { WordLookupProvider } from "./word-lookup-popover";

type ScreenMode =
  | "decks"
  | "study"
  | "audio-quiz"
  | "list"
  | "grammar"
  | "grammar-lesson";

// Portal adaptörü: URL arama parametresi hydration güvenli okuma (useSyncExternalStore).
function subscribeToLocation(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("popstate", onStoreChange);
  window.addEventListener("hashchange", onStoreChange);
  return () => {
    window.removeEventListener("popstate", onStoreChange);
    window.removeEventListener("hashchange", onStoreChange);
  };
}

function getLocationSearch(): string {
  if (typeof window === "undefined") return "";
  return window.location.search;
}

function getServerLocationSearch(): string {
  return "";
}

function updateUrlParams(
  deckId: DeckId | "QUICK" | null,
  mode?: "audio-quiz" | "grammar" | null,
  unitId?: string | null
): void {
  if (typeof window === "undefined") return;
  try {
    const url = new URL(window.location.href);
    if (deckId) {
      url.searchParams.set("deck", deckId);
    } else {
      url.searchParams.delete("deck");
    }
    if (mode === "audio-quiz" || mode === "grammar") {
      url.searchParams.set("mode", mode);
    } else {
      url.searchParams.delete("mode");
    }
    if (unitId) {
      url.searchParams.set("unit", unitId);
    } else {
      url.searchParams.delete("unit");
    }
    const nextUrl = `${url.pathname}${url.search}${url.hash}`;
    window.history.replaceState(window.history.state, "", nextUrl);
  } catch {
    // URL güncellemesi desteklenmiyorsa sessiz geçilir.
  }
}

export function EnglishApp() {
  const [bundle, setBundle] = useState<LexiconBundle | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [screen, setScreen] = useState<ScreenMode>("decks");
  const [navDirection, setNavDirection] = useState<1 | -1>(1);
  const [homeMode, setHomeMode] = useState<HomeStudyMode>("cards");
  const [activeDeck, setActiveDeck] = useState<DeckId | null>(null);
  const [activeGrammarUnitId, setActiveGrammarUnitId] = useState<string | null>(
    null
  );
  const [grammarLessonTab, setGrammarLessonTab] = useState<
    "lesson" | "practice"
  >("lesson");
  const [audioQuizDeck, setAudioQuizDeck] = useState<DeckId | "QUICK" | null>(
    null
  );
  const [audioQuizDifficulty, setAudioQuizDifficulty] =
    useState<AudioQuizDifficulty>("similar");
  const [audioQuizLength, setAudioQuizLength] = useState<AudioQuizLength>(10);
  const [audioQuizSeed, setAudioQuizSeed] = useState<number>(() =>
    nextShuffleSeed(17)
  );
  const [sessionVersion, setSessionVersion] = useState(0);
  const [shuffleSeed, setShuffleSeed] = useState<number>(() =>
    nextShuffleSeed(0)
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  // Portal adaptörü: Next.js SSR'da sunucu ve ilk istemci render'ı aynı olmalı
  // (hydration). URL arama parametresi hydration güvenli biçimde okunur: sunucu
  // anında boş dize, tarayıcıda gerçek sorgu; fark mount sonrası yeniden çizime
  // yol açar ama ilk render eşleşir.
  const search = useSyncExternalStore(
    subscribeToLocation,
    getLocationSearch,
    getServerLocationSearch
  );
  const startedWithWelcome = shouldShowWelcomeIntro(search);
  const [entryPhaseOverride, setEntryPhaseOverride] = useState<AppEntryPhase | null>(
    null
  );
  const baseEntryPhase: AppEntryPhase = startedWithWelcome ? "welcome" : "ready";
  const entryPhase = entryPhaseOverride ?? baseEntryPhase;
  const [portalOrigin, setPortalOrigin] = useState<PortalOrigin>(
    DEFAULT_PORTAL_ORIGIN
  );
  const portalOriginRef = useRef<PortalOrigin>(DEFAULT_PORTAL_ORIGIN);
  const appShellRef = useRef<HTMLDivElement | null>(null);

  const {
    hydrated,
    progress,
    settings,
    deckCursor,
    lastActiveDeck,
    undoStack,
    setStatus,
    setDeckCursor,
    setLastActiveDeck,
    undo,
    updateSettings,
    resetAllProgress,
  } = useEnglishStore();

  const {
    snapshot: grammarSnapshot,
    markLessonRead: markGrammarLessonRead,
    recordAttempt: recordGrammarAttemptRaw,
    resetAllGrammar,
  } = useGrammarStore();

  const {
    snapshot: grammarLabSnapshot,
    markCompleted: markGrammarLabCompleted,
    markTopicDrillCompleted: markGrammarLabTopicDrillCompleted,
    recordMistake: recordGrammarLabMistake,
    recordSrsReview: recordGrammarLabSrsReview,
    removeMistake: removeGrammarLabMistake,
    resetAllLab: resetAllGrammarLab,
  } = useGrammarLabStore();

  // Yol Haritası alıştırmalarındaki hatalar da Kişisel Hata Defteri & SRS sistemine akar.
  const recordGrammarAttempt = useCallback(
    (unitId: string, exerciseId: string, correct: boolean) => {
      recordGrammarAttemptRaw(unitId, exerciseId, correct);
      if (!correct) {
        const hit = getExerciseById(exerciseId);
        if (hit) {
          const ex = hit.exercise;
          const originalSentence =
            ex.type === "cloze"
              ? ex.fullSentence
              : ex.type === "contrast"
                ? ex.options[ex.answerIndex]
                : ex.correctSentence;
          recordGrammarLabMistake({
            id: `roadmap:${exerciseId}`,
            sourceMethod: "roadmap",
            category: inferErrorCategoryFromUnitId(hit.unit.id),
            level: hit.unit.level,
            unitId: hit.unit.id,
            ruleTitleTr: hit.unit.title,
            originalSentence,
            explanationTr: ex.explanation,
          });
        }
      }
    },
    [recordGrammarAttemptRaw, recordGrammarLabMistake]
  );

  useEffect(() => () => {
    stopSpeech();
    discardPiperWorker();
  }, []);
  // Cache the worker's code for users who downloaded voices on an older release.
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    let active = true;
    const prepareOfflineAudio = () => {
      if (!navigator.onLine || !navigator.serviceWorker.controller) return;
      void listStoredLocalNeuralVoices().then((voices) => {
        if (active && voices.length > 0) void preparePiperWorker();
      });
    };
    navigator.serviceWorker.addEventListener("controllerchange", prepareOfflineAudio);
    window.addEventListener("online", prepareOfflineAudio);
    prepareOfflineAudio();
    return () => {
      active = false;
      navigator.serviceWorker.removeEventListener("controllerchange", prepareOfflineAudio);
      window.removeEventListener("online", prepareOfflineAudio);
    };
  }, []);


  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(true);
  const { resolvedTheme: nextResolvedTheme, setTheme: setNextTheme } = useTheme();
  const setNextThemeRef = useRef(setNextTheme);
  const lastSyncedThemeRef = useRef<ResolvedTheme | null>(null);
  const prevNextResolvedThemeRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    setNextThemeRef.current = setNextTheme;
  }, [setNextTheme]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = () => setSystemPrefersDark(mq.matches);
    const timer = window.setTimeout(sync, 0);
    const unsub = subscribeSystemTheme(sync);
    return () => {
      window.clearTimeout(timer);
      unsub();
    };
  }, []);

  const resolvedTheme: ResolvedTheme = hydrated
    ? resolveEffectiveTheme(settings.theme, systemPrefersDark)
    : nextResolvedTheme === "light"
      ? "light"
      : "dark";

  // Tema ayarını belgeye ve portalın next-themes yöneticisine eşitle.
  useEffect(() => {
    if (!hydrated) return;
    const applied = applyThemeToDocument(settings.theme);
    lastSyncedThemeRef.current = applied;
    setNextThemeRef.current(applied);
  }, [hydrated, settings.theme, systemPrefersDark]);

  // Masaüstü portal üst çubuğundaki tema anahtarı değişirse /ingilizce ayarını da eşitle.
  useEffect(() => {
    const prev = prevNextResolvedThemeRef.current;
    prevNextResolvedThemeRef.current = nextResolvedTheme;
    if (!hydrated) return;
    if (prev === undefined || prev === nextResolvedTheme) return;
    if (nextResolvedTheme !== "light" && nextResolvedTheme !== "dark") return;
    if (lastSyncedThemeRef.current === nextResolvedTheme) return;
    lastSyncedThemeRef.current = nextResolvedTheme;
    applyThemeToDocument(nextResolvedTheme);
    updateSettings({ theme: nextResolvedTheme });
  }, [nextResolvedTheme, hydrated, settings.theme, updateSettings]);

  // /ingilizce kapsamlı PWA servis çalışanını yalnızca üretim ortamında kaydet.
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      !window.isSecureContext ||
      process.env.NODE_ENV !== "production"
    ) {
      return;
    }
    const register = () => {
      void navigator.serviceWorker
        .register("/ingilizce-sw.js", {
          scope: "/ingilizce",
          updateViaCache: "none",
        })
        .catch(() => {
          // Servis çalışanı kısıtlı ortamlarda sessiz geçilir.
        });
    };
    if (document.readyState === "complete") {
      register();
      return;
    }
    window.addEventListener("load", register, { once: true });
    return () => window.removeEventListener("load", register);
  }, []);

  // Obsidyen giriş ekranı ve portal açılışı sırasında mobil durum çubuğu rengini #050507 ile uyumlu tut.
  useEffect(() => {
    if (typeof document === "undefined") return;
    const metas = Array.from(
      document.querySelectorAll('meta[name="theme-color"]')
    );
    if (metas.length === 0) return;
    for (const meta of metas) {
      const media = (meta.getAttribute("media") || "").toLowerCase();
      const prefersDark = media.includes("dark");
      if (entryPhase !== "ready") {
        meta.setAttribute("content", "#050507");
      } else {
        const color =
          resolvedTheme === "dark"
            ? "#09090b"
            : prefersDark
              ? "#09090b"
              : "#f7f7f5";
        meta.setAttribute("content", color);
      }
    }
  }, [entryPhase, resolvedTheme]);

  const handleEnterFromWelcome = useCallback(
    (origin: PortalOrigin) => {
      portalOriginRef.current = origin;
      setPortalOrigin(origin);
      setEntryPhaseOverride((prev) =>
        advanceEntryPhase(prev ?? baseEntryPhase, "ENTER_REQUESTED")
      );
    },
    [baseEntryPhase]
  );

  const handlePortalComplete = useCallback(() => {
    if (appShellRef.current) {
      appShellRef.current.style.transform = "";
      appShellRef.current.style.transformOrigin = "";
      appShellRef.current.style.opacity = "";
      appShellRef.current.style.willChange = "";
    }
    setEntryPhaseOverride((prev) =>
      advanceEntryPhase(prev ?? baseEntryPhase, "PORTAL_COMPLETE")
    );
  }, [baseEntryPhase]);

  const handlePortalFrame = useCallback(
    (appScale: number, appOpacity: number) => {
      const el = appShellRef.current;
      if (!el) return;
      const origin = portalOriginRef.current;
      el.style.willChange = "transform, opacity";
      el.style.transformOrigin = `${(origin.x * 100).toFixed(2)}% ${(origin.y * 100).toFixed(2)}%`;
      el.style.transform = `translate3d(0, 0, 0) scale(${appScale})`;
      el.style.opacity = String(appOpacity);
    },
    []
  );

  useEffect(() => {
    configureSpeechPreferences({
      engine: settings.ttsEngine,
      voice: settings.ttsVoice,
      turkishVoice: settings.ttsTurkishVoice,
    });
  }, [settings.ttsEngine, settings.ttsTurkishVoice, settings.ttsVoice]);

  useEffect(() => {
    let active = true;
    loadLexiconBundle()
      .then((data) => {
        if (!active) return;
        setBundle(data);
        setLoadError(null);
        if (typeof window !== "undefined") {
          const params = new URLSearchParams(window.location.search);
          const paramDeck = params.get("deck");
          const paramMode = params.get("mode");
          const paramUnit = params.get("unit");
          if (paramMode === "grammar") {
            const matchedUnit = getGrammarUnitById(paramUnit);
            if (matchedUnit) {
              setActiveGrammarUnitId(matchedUnit.id);
              setGrammarLessonTab("lesson");
              setScreen("grammar-lesson");
            } else {
              setScreen("grammar");
            }
          } else if (paramMode === "audio-quiz") {
            setHomeMode("audio-quiz");
            if (paramDeck === "QUICK" || isDeckId(paramDeck)) {
              setAudioQuizDeck(paramDeck);
              setScreen("audio-quiz");
            }
          } else if (isDeckId(paramDeck)) {
            setActiveDeck(paramDeck);
            setScreen("study");
          }
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        setLoadError(
          err instanceof Error ? err.message : "Sözlük verisi yüklenemedi."
        );
      });
    return () => {
      active = false;
    };
  }, []);

  const handleOpenDeck = useCallback(
    (deckId: DeckId) => {
      setNavDirection(1);
      if (homeMode === "audio-quiz") {
        setAudioQuizDeck(deckId);
        setAudioQuizSeed((prev) => nextShuffleSeed(prev));
        setScreen("audio-quiz");
        updateUrlParams(deckId, "audio-quiz");
        return;
      }
      if (settings.order === "shuffle") {
        setShuffleSeed((prev) => nextShuffleSeed(prev));
      }
      setLastActiveDeck(deckId);
      setActiveDeck(deckId);
      setScreen("study");
      setSessionVersion((v) => v + 1);
      updateUrlParams(deckId, null);
    },
    [homeMode, setLastActiveDeck, settings.order]
  );

  const handleResumeDeck = useCallback(
    (deckId: DeckId) => {
      setNavDirection(1);
      setHomeMode("cards");
      if (settings.order === "shuffle") {
        setShuffleSeed((prev) => nextShuffleSeed(prev));
      }
      setLastActiveDeck(deckId);
      setActiveDeck(deckId);
      setScreen("study");
      setSessionVersion((v) => v + 1);
      updateUrlParams(deckId, null);
    },
    [setLastActiveDeck, settings.order]
  );

  const handleStartAudioQuizQuick = useCallback(() => {
    setNavDirection(1);
    setAudioQuizDeck("QUICK");
    setAudioQuizSeed((prev) => nextShuffleSeed(prev));
    setScreen("audio-quiz");
    updateUrlParams("QUICK", "audio-quiz");
  }, []);

  const handleRestartAudioQuiz = useCallback(() => {
    setAudioQuizSeed((prev) => nextShuffleSeed(prev));
  }, []);

  const handleBackToDecks = useCallback(() => {
    setNavDirection(-1);
    setScreen("decks");
    setActiveDeck(null);
    setAudioQuizDeck(null);
    updateUrlParams(null, null);
  }, []);

  const handleOpenList = useCallback(() => {
    setNavDirection(1);
    setScreen("list");
    setActiveDeck(null);
    setAudioQuizDeck(null);
    updateUrlParams(null, null);
  }, []);

  const handleOpenGrammar = useCallback(() => {
    setNavDirection(1);
    setScreen("grammar");
    setActiveDeck(null);
    setAudioQuizDeck(null);
    updateUrlParams(null, "grammar", null);
  }, []);

  const handleOpenGrammarUnit = useCallback(
    (unitId: string, initialTab: "lesson" | "practice" = "lesson") => {
      setNavDirection(1);
      setActiveGrammarUnitId(unitId);
      setGrammarLessonTab(initialTab);
      setScreen("grammar-lesson");
      updateUrlParams(null, "grammar", unitId);
    },
    []
  );

  const handleBackToGrammarRoadmap = useCallback(() => {
    setNavDirection(-1);
    setScreen("grammar");
    updateUrlParams(null, "grammar", null);
  }, []);

  const handleNavigateCardsFromGrammar = useCallback(() => {
    setNavDirection(-1);
    setHomeMode("cards");
    setScreen("decks");
    setActiveDeck(null);
    setAudioQuizDeck(null);
    updateUrlParams(null, null);
  }, []);

  const handleNavigateAudioQuizFromGrammar = useCallback(() => {
    setNavDirection(-1);
    setHomeMode("audio-quiz");
    setScreen("decks");
    setActiveDeck(null);
    setAudioQuizDeck(null);
    updateUrlParams(null, null);
  }, []);

  const handleSelectMobileTab = useCallback(
    (tab: MobileBottomTabId) => {
      triggerHaptic("tap", settings.haptics);
      if (tab === "settings") {
        setSettingsOpen(true);
        return;
      }
      setSettingsOpen(false);
      if (tab === "grammar") {
        if (screen !== "grammar") {
          setNavDirection(screen === "decks" ? 1 : -1);
          setScreen("grammar");
          setActiveDeck(null);
          setAudioQuizDeck(null);
          updateUrlParams(null, "grammar", null);
        }
        return;
      }
      if (tab === "list") {
        if (screen !== "list") {
          setNavDirection(1);
          setScreen("list");
          setActiveDeck(null);
          setAudioQuizDeck(null);
          updateUrlParams(null, null);
        }
        return;
      }
      const nextHomeMode: HomeStudyMode =
        tab === "audio-quiz" ? "audio-quiz" : "cards";
      setHomeMode(nextHomeMode);
      if (screen !== "decks") {
        setNavDirection(-1);
        setScreen("decks");
        setActiveDeck(null);
        setAudioQuizDeck(null);
        updateUrlParams(null, null);
      }
    },
    [screen, settings.haptics]
  );

  const handleUpdateSettings = useCallback(
    (patch: Partial<EnglishSettings>) => {
      const skipKnownChanged =
        patch.skipKnown !== undefined &&
        patch.skipKnown !== settings.skipKnown;
      const orderChanged =
        patch.order !== undefined && patch.order !== settings.order;

      if (patch.order === "shuffle" && orderChanged) {
        setShuffleSeed((prev) => nextShuffleSeed(prev));
      }

      updateSettings(patch);

      // Yön (EN → TR / TR → EN) değişiminde mevcut kart korunur;
      // sıra veya bildiklerimi atla değişiminde oturum kuyruğu yeniden kurulur.
      if ((skipKnownChanged || orderChanged) && screen === "study") {
        setSessionVersion((v) => v + 1);
      }
    },
    [screen, settings.order, settings.skipKnown, updateSettings]
  );

  const handleQuickToggleTheme = useCallback(() => {
    triggerHaptic("tap", settings.haptics);
    const nextTheme: ResolvedTheme = resolvedTheme === "dark" ? "light" : "dark";
    lastSyncedThemeRef.current = nextTheme;
    applyThemeToDocument(nextTheme);
    setNextThemeRef.current(nextTheme);
    updateSettings({ theme: nextTheme });
  }, [resolvedTheme, settings.haptics, updateSettings]);

  const handleChangeDirection = useCallback(
    (direction: CardDirection) => {
      handleUpdateSettings({ direction });
    },
    [handleUpdateSettings]
  );

  const handleChangeOrder = useCallback(
    (order: DeckOrder) => {
      handleUpdateSettings({ order });
    },
    [handleUpdateSettings]
  );

  const handleToggleDirection = useCallback(() => {
    handleUpdateSettings({
      direction: settings.direction === "en-tr" ? "tr-en" : "en-tr",
    });
  }, [handleUpdateSettings, settings.direction]);

  const handleToggleOrder = useCallback(() => {
    handleUpdateSettings({
      order: settings.order === "sequential" ? "shuffle" : "sequential",
    });
  }, [handleUpdateSettings, settings.order]);

  const handleReshuffle = useCallback(() => {
    setShuffleSeed((prev) => nextShuffleSeed(prev));
    setSessionVersion((v) => v + 1);
  }, []);

  const handleJumpToSection = useCallback(
    (section: string) => {
      if (!bundle || !activeDeck || activeDeck === "WEAK") return;
      const cursor = findSectionStartCursor(bundle, activeDeck, section);
      if (settings.order === "shuffle") {
        updateSettings({ order: "sequential" });
      }
      setDeckCursor(activeDeck, cursor);
      setSessionVersion((v) => v + 1);
    },
    [activeDeck, bundle, setDeckCursor, settings.order, updateSettings]
  );

  const handleRestartDeck = useCallback(() => {
    if (!activeDeck) return;
    if (settings.order === "shuffle") {
      // Karışık modda yeniden başlatma yeni bir karıştırma turu açar; sıralı konum korunur.
      setShuffleSeed((prev) => nextShuffleSeed(prev));
      setSessionVersion((v) => v + 1);
      return;
    }
    setDeckCursor(activeDeck, 0);
    setSessionVersion((v) => v + 1);
  }, [activeDeck, setDeckCursor, settings.order]);

  const handleResetCards = useCallback(() => {
    resetAllProgress();
    setSessionVersion((v) => v + 1);
    toast.success("Kart ilerlemesi sıfırlandı.");
  }, [resetAllProgress]);

  const handleResetGrammar = useCallback(() => {
    resetAllGrammar();
    resetAllGrammarLab();
    toast.success("Gramer ilerlemesi sıfırlandı.");
  }, [resetAllGrammar, resetAllGrammarLab]);

  const handleResetAudioQuiz = useCallback(() => {
    resetAudioQuizStats();
    toast.success("Duy ve Seç istatistikleri sıfırlandı.");
  }, []);

  const handleResetAll = useCallback(() => {
    resetAllProgress();
    resetAllGrammar();
    resetAllGrammarLab();
    resetAudioQuizStats();
    setSessionVersion((v) => v + 1);
    toast.success("Tüm ilerleme sıfırlandı.");
  }, [resetAllGrammar, resetAllGrammarLab, resetAllProgress]);

  const handleMarkListItem = useCallback(
    (id: string, status: Extract<MasteryStatus, "biliyorum" | "bilmiyorum">) => {
      setStatus(id, status);
    },
    [setStatus]
  );

  const handleMarkNetworkStatus = useCallback(
    (id: string, status: Extract<MasteryStatus, "biliyorum" | "bilmiyorum">) => {
      setStatus(id, status, undefined, { recordUndo: false });
    },
    [setStatus]
  );

  const handleOpenSettings = useCallback(() => {
    setSettingsOpen(true);
  }, []);

  const handleCloseSettings = useCallback(() => {
    setSettingsOpen(false);
  }, []);

  const handleOpenWeakDeck = useCallback(() => {
    setNavDirection(1);
    setHomeMode("cards");
    setLastActiveDeck("WEAK");
    setActiveDeck("WEAK");
    setScreen("study");
    setSessionVersion((v) => v + 1);
    updateUrlParams("WEAK", null);
  }, [setLastActiveDeck]);

  if (loadError) {
    return (
      <div className="app-atmosphere flex h-full w-full flex-col items-center justify-center px-6 text-center">
        <div className="glass-card max-w-sm rounded-[28px] px-6 py-8">
          <p className="text-sm text-foreground">{loadError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="glass-control mt-5 inline-flex min-h-[48px] items-center justify-center rounded-2xl px-6 text-sm font-medium text-foreground"
          >
            Yeniden dene
          </button>
        </div>
      </div>
    );
  }

  const isAppReady = Boolean(bundle && hydrated);

  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domMax} strict>
        {startedWithWelcome ? (
          <>
            <ShopifyPortalTransition
              active={entryPhase === "transitioning"}
              origin={portalOrigin}
              onComplete={handlePortalComplete}
              onFrame={handlePortalFrame}
            />
            <WelcomeStackReveal
              open={entryPhase === "welcome"}
              ready={isAppReady}
              totalWords={bundle?.total}
              hapticsEnabled={settings.haptics}
              onEnter={handleEnterFromWelcome}
            />
          </>
        ) : (
          <FreshStartLoader ready={isAppReady} totalWords={bundle?.total} />
        )}

        {isAppReady && bundle ? (
          <WordLookupProvider bundle={bundle} hapticsEnabled={settings.haptics}>
            <div
              ref={appShellRef}
              data-testid="english-app"
              className="app-atmosphere relative flex h-full w-full flex-col overflow-hidden text-foreground"
            >
              <OfflineBanner />
              <div className="relative min-h-0 flex-1 overflow-hidden">
              <AnimatePresence mode="popLayout" initial={false} custom={navDirection}>
                {screen === "decks" ? (
                  <m.div
                    key="screen-decks"
                    custom={navDirection}
                    variants={SCREEN_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    transition={SCREEN_TRANSITION}
                    className="absolute inset-0 h-full w-full"
                  >
                  <DeckList
                    bundle={bundle}
                    progress={progress}
                    deckCursor={deckCursor}
                    lastActiveDeck={lastActiveDeck}
                    homeMode={homeMode}
                    audioQuizDifficulty={audioQuizDifficulty}
                    audioQuizLength={audioQuizLength}
                    direction={settings.direction}
                    order={settings.order}
                    resolvedTheme={resolvedTheme}
                    onChangeHomeMode={setHomeMode}
                    onChangeAudioQuizDifficulty={setAudioQuizDifficulty}
                    onChangeAudioQuizLength={setAudioQuizLength}
                    onStartAudioQuizQuick={handleStartAudioQuizQuick}
                    onToggleTheme={handleQuickToggleTheme}
                    onChangeDirection={handleChangeDirection}
                    onChangeOrder={handleChangeOrder}
                    onSelectDeck={handleOpenDeck}
                    onResumeDeck={handleResumeDeck}
                    onOpenList={handleOpenList}
                    onOpenGrammar={handleOpenGrammar}
                    onOpenSettings={handleOpenSettings}
                  />
                  </m.div>
                ) : null}

                {screen === "study" && activeDeck ? (
                  <m.div
                    key={`screen-study-${activeDeck}`}
                    custom={navDirection}
                    variants={SCREEN_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    transition={SCREEN_TRANSITION}
                    className="absolute inset-0 h-full w-full"
                  >
                  <StudyScreen
                    key={`${activeDeck}:${sessionVersion}`}
                    bundle={bundle}
                    deckId={activeDeck}
                    initialCursor={deckCursor[activeDeck] ?? 0}
                    shuffleSeed={shuffleSeed}
                    progress={progress}
                    settings={settings}
                    undoStack={undoStack}
                    settingsOpen={settingsOpen}
                    onBackToDecks={handleBackToDecks}
                    onOpenSettings={handleOpenSettings}
                    onOpenWeakDeck={handleOpenWeakDeck}
                    onRestartDeck={handleRestartDeck}
                    onToggleDirection={handleToggleDirection}
                    onToggleOrder={handleToggleOrder}
                    onReshuffle={handleReshuffle}
                    onCommitStatus={setStatus}
                    onMarkNetworkStatus={handleMarkNetworkStatus}
                    onUndo={undo}
                  />
                  </m.div>
                ) : null}

                {screen === "audio-quiz" && audioQuizDeck ? (
                  <m.div
                    key={`screen-audio-quiz-${audioQuizDeck}`}
                    custom={navDirection}
                    variants={SCREEN_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    transition={SCREEN_TRANSITION}
                    className="absolute inset-0 h-full w-full"
                  >
                  <AudioQuizScreen
                    key={`${audioQuizDeck}:${audioQuizSeed}`}
                    bundle={bundle}
                    deckId={audioQuizDeck}
                    difficulty={audioQuizDifficulty}
                    roundLength={audioQuizLength}
                    seed={audioQuizSeed}
                    progress={progress}
                    settings={settings}
                    settingsOpen={settingsOpen}
                    onBackToDecks={handleBackToDecks}
                    onOpenSettings={handleOpenSettings}
                    onRestartRound={handleRestartAudioQuiz}
                    onMarkStatus={handleMarkListItem}
                  />
                  </m.div>
                ) : null}

                {screen === "list" ? (
                  <m.div
                    key="screen-list"
                    custom={navDirection}
                    variants={SCREEN_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    transition={SCREEN_TRANSITION}
                    className="absolute inset-0 h-full w-full"
                  >
                    <WordList
                      bundle={bundle}
                      progress={progress}
                      settings={settings}
                      onBack={handleBackToDecks}
                      onMarkItem={handleMarkListItem}
                    />
                  </m.div>
                ) : null}

                {screen === "grammar" ? (
                  <m.div
                    key="screen-grammar"
                    custom={navDirection}
                    variants={SCREEN_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    transition={SCREEN_TRANSITION}
                    className="absolute inset-0 h-full w-full"
                  >
                    <GrammarRoadmapScreen
                      snapshot={grammarSnapshot}
                      labSnapshot={grammarLabSnapshot}
                      settings={settings}
                      resolvedTheme={resolvedTheme}
                      onSelectUnit={handleOpenGrammarUnit}
                      onRecordAttempt={recordGrammarAttempt}
                      onMarkLabCompleted={markGrammarLabCompleted}
                      onMarkLabTopicDrillCompleted={
                        markGrammarLabTopicDrillCompleted
                      }
                      onRecordLabMistake={recordGrammarLabMistake}
                      onRecordLabSrsReview={recordGrammarLabSrsReview}
                      onRemoveLabMistake={removeGrammarLabMistake}
                      onNavigateCards={handleNavigateCardsFromGrammar}
                      onNavigateAudioQuiz={handleNavigateAudioQuizFromGrammar}
                      onNavigateList={handleOpenList}
                      onToggleTheme={handleQuickToggleTheme}
                      onOpenSettings={handleOpenSettings}
                    />
                  </m.div>
                ) : null}

                {screen === "grammar-lesson" &&
                getGrammarUnitById(activeGrammarUnitId) ? (
                  <m.div
                    key={`screen-grammar-lesson-${activeGrammarUnitId}`}
                    custom={navDirection}
                    variants={SCREEN_VARIANTS}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    transition={SCREEN_TRANSITION}
                    className="absolute inset-0 h-full w-full"
                  >
                    <GrammarLessonScreen
                      unit={getGrammarUnitById(activeGrammarUnitId)!}
                      progress={
                        grammarSnapshot.units[activeGrammarUnitId!]
                      }
                      bundle={bundle}
                      settings={settings}
                      initialTab={grammarLessonTab}
                      onBackToRoadmap={handleBackToGrammarRoadmap}
                      onSelectUnit={(unitId) =>
                        handleOpenGrammarUnit(unitId, "lesson")
                      }
                      onMarkLessonRead={markGrammarLessonRead}
                      onRecordAttempt={recordGrammarAttempt}
                    />
                  </m.div>
                ) : null}
              </AnimatePresence>
              </div>

              <MobileBottomNav
                visible={shouldShowMobileBottomNav(screen)}
                activeTab={resolveMobileBottomNavTab({
                  screen,
                  homeMode,
                  settingsOpen,
                })}
                onSelectTab={handleSelectMobileTab}
              />

              <SettingsSheet
                open={settingsOpen}
                onClose={handleCloseSettings}
                bundle={bundle}
                progress={progress}
                deckCursor={deckCursor}
                grammarSnapshot={grammarSnapshot}
                grammarLabSnapshot={grammarLabSnapshot}
                activeDeck={screen === "study" ? activeDeck : null}
                settings={settings}
                onUpdateSettings={handleUpdateSettings}
                onJumpToSection={handleJumpToSection}
                onRestartDeck={handleRestartDeck}
                onResetCards={handleResetCards}
                onResetGrammar={handleResetGrammar}
                onResetAudioQuiz={handleResetAudioQuiz}
                onResetAll={handleResetAll}
              />
            </div>
          </WordLookupProvider>
        ) : null}
      </LazyMotion>
    </MotionConfig>
  );
}
