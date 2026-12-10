"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  domMax,
  LazyMotion,
  m,
  MotionConfig,
} from "framer-motion";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  findSectionStartCursor,
  isDeckId,
  nextShuffleSeed,
} from "@/lib/ingilizce/deck";
import { loadLexiconBundle } from "@/lib/ingilizce/lexicon-loader";
import {
  SCREEN_TRANSITION,
  SCREEN_VARIANTS,
} from "@/lib/ingilizce/motion-presets";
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
import type {
  AudioQuizDifficulty,
  AudioQuizLength,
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
import { OfflineBanner } from "./pwa-controls";
import { SettingsSheet } from "./settings-sheet";
import { StudyScreen } from "./study-screen";
import { WordList } from "./word-list";
import { WordLookupProvider } from "./word-lookup-popover";

type ScreenMode = "decks" | "study" | "audio-quiz" | "list";

function updateUrlParams(
  deckId: DeckId | "QUICK" | null,
  mode?: "audio-quiz" | null
): void {
  if (typeof window === "undefined") return;
  try {
    const url = new URL(window.location.href);
    if (deckId) {
      url.searchParams.set("deck", deckId);
    } else {
      url.searchParams.delete("deck");
    }
    if (mode === "audio-quiz") {
      url.searchParams.set("mode", "audio-quiz");
    } else {
      url.searchParams.delete("mode");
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
  const store = useEnglishStore();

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

  const resolvedTheme: ResolvedTheme = store.hydrated
    ? resolveEffectiveTheme(store.settings.theme, systemPrefersDark)
    : nextResolvedTheme === "light"
      ? "light"
      : "dark";

  // Tema ayarını belgeye ve portalın next-themes yöneticisine eşitle.
  useEffect(() => {
    if (!store.hydrated) return;
    const applied = applyThemeToDocument(store.settings.theme);
    lastSyncedThemeRef.current = applied;
    setNextThemeRef.current(applied);
  }, [store.hydrated, store.settings.theme, systemPrefersDark]);

  // Masaüstü portal üst çubuğundaki tema anahtarı değişirse /ingilizce ayarını da eşitle.
  useEffect(() => {
    const prev = prevNextResolvedThemeRef.current;
    prevNextResolvedThemeRef.current = nextResolvedTheme;
    if (!store.hydrated) return;
    if (prev === undefined || prev === nextResolvedTheme) return;
    if (nextResolvedTheme !== "light" && nextResolvedTheme !== "dark") return;
    if (lastSyncedThemeRef.current === nextResolvedTheme) return;
    lastSyncedThemeRef.current = nextResolvedTheme;
    applyThemeToDocument(nextResolvedTheme);
    store.updateSettings({ theme: nextResolvedTheme });
  }, [nextResolvedTheme, store]);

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

  useEffect(() => {
    configureSpeechPreferences({
      engine: store.settings.ttsEngine,
      voice: store.settings.ttsVoice,
      turkishVoice: store.settings.ttsTurkishVoice,
    });
  }, [
    store.settings.ttsEngine,
    store.settings.ttsTurkishVoice,
    store.settings.ttsVoice,
  ]);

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
          if (paramMode === "audio-quiz") {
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
      if (store.settings.order === "shuffle") {
        setShuffleSeed((prev) => nextShuffleSeed(prev));
      }
      setActiveDeck(deckId);
      setScreen("study");
      setSessionVersion((v) => v + 1);
      updateUrlParams(deckId, null);
    },
    [homeMode, store.settings.order]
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

  const handleUpdateSettings = useCallback(
    (patch: Partial<EnglishSettings>) => {
      const skipKnownChanged =
        patch.skipKnown !== undefined &&
        patch.skipKnown !== store.settings.skipKnown;
      const orderChanged =
        patch.order !== undefined && patch.order !== store.settings.order;

      if (patch.order === "shuffle" && orderChanged) {
        setShuffleSeed((prev) => nextShuffleSeed(prev));
      }

      store.updateSettings(patch);

      // Yön (EN → TR / TR → EN) değişiminde mevcut kart korunur;
      // sıra veya bildiklerimi atla değişiminde oturum kuyruğu yeniden kurulur.
      if ((skipKnownChanged || orderChanged) && screen === "study") {
        setSessionVersion((v) => v + 1);
      }
    },
    [screen, store]
  );

  const handleQuickToggleTheme = useCallback(() => {
    const nextTheme: ResolvedTheme = resolvedTheme === "dark" ? "light" : "dark";
    lastSyncedThemeRef.current = nextTheme;
    applyThemeToDocument(nextTheme);
    setNextThemeRef.current(nextTheme);
    store.updateSettings({ theme: nextTheme });
  }, [resolvedTheme, store]);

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
      direction: store.settings.direction === "en-tr" ? "tr-en" : "en-tr",
    });
  }, [handleUpdateSettings, store.settings.direction]);

  const handleToggleOrder = useCallback(() => {
    handleUpdateSettings({
      order: store.settings.order === "sequential" ? "shuffle" : "sequential",
    });
  }, [handleUpdateSettings, store.settings.order]);

  const handleReshuffle = useCallback(() => {
    setShuffleSeed((prev) => nextShuffleSeed(prev));
    setSessionVersion((v) => v + 1);
  }, []);

  const handleJumpToSection = useCallback(
    (section: string) => {
      if (!bundle || !activeDeck || activeDeck === "WEAK") return;
      const cursor = findSectionStartCursor(bundle, activeDeck, section);
      if (store.settings.order === "shuffle") {
        store.updateSettings({ order: "sequential" });
      }
      store.setDeckCursor(activeDeck, cursor);
      setSessionVersion((v) => v + 1);
    },
    [activeDeck, bundle, store]
  );

  const handleRestartDeck = useCallback(() => {
    if (!activeDeck) return;
    if (store.settings.order === "shuffle") {
      // Karışık modda yeniden başlatma yeni bir karıştırma turu açar; sıralı konum korunur.
      setShuffleSeed((prev) => nextShuffleSeed(prev));
      setSessionVersion((v) => v + 1);
      return;
    }
    store.setDeckCursor(activeDeck, 0);
    setSessionVersion((v) => v + 1);
  }, [activeDeck, store]);

  const handleResetAll = useCallback(() => {
    store.resetAllProgress();
    setSessionVersion((v) => v + 1);
    toast.success("Tüm ilerleme sıfırlandı.");
  }, [store]);

  const handleMarkListItem = useCallback(
    (id: string, status: Extract<MasteryStatus, "biliyorum" | "bilmiyorum">) => {
      store.setStatus(id, status);
    },
    [store]
  );

  const handleMarkNetworkStatus = useCallback(
    (id: string, status: Extract<MasteryStatus, "biliyorum" | "bilmiyorum">) => {
      store.setStatus(id, status, undefined, { recordUndo: false });
    },
    [store]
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
    setActiveDeck("WEAK");
    setScreen("study");
    setSessionVersion((v) => v + 1);
    updateUrlParams("WEAK", null);
  }, []);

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

  const isAppReady = Boolean(bundle && store.hydrated);

  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domMax} strict>
        <FreshStartLoader ready={isAppReady} totalWords={bundle?.total} />

        {isAppReady && bundle ? (
          <WordLookupProvider bundle={bundle}>
            <div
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
                    progress={store.progress}
                    homeMode={homeMode}
                    audioQuizDifficulty={audioQuizDifficulty}
                    audioQuizLength={audioQuizLength}
                    direction={store.settings.direction}
                    order={store.settings.order}
                    resolvedTheme={resolvedTheme}
                    onChangeHomeMode={setHomeMode}
                    onChangeAudioQuizDifficulty={setAudioQuizDifficulty}
                    onChangeAudioQuizLength={setAudioQuizLength}
                    onStartAudioQuizQuick={handleStartAudioQuizQuick}
                    onToggleTheme={handleQuickToggleTheme}
                    onChangeDirection={handleChangeDirection}
                    onChangeOrder={handleChangeOrder}
                    onSelectDeck={handleOpenDeck}
                    onOpenList={handleOpenList}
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
                    initialCursor={store.deckCursor[activeDeck] ?? 0}
                    shuffleSeed={shuffleSeed}
                    progress={store.progress}
                    settings={store.settings}
                    undoStack={store.undoStack}
                    settingsOpen={settingsOpen}
                    onBackToDecks={handleBackToDecks}
                    onOpenSettings={handleOpenSettings}
                    onOpenWeakDeck={handleOpenWeakDeck}
                    onRestartDeck={handleRestartDeck}
                    onToggleDirection={handleToggleDirection}
                    onToggleOrder={handleToggleOrder}
                    onReshuffle={handleReshuffle}
                    onCommitStatus={store.setStatus}
                    onMarkNetworkStatus={handleMarkNetworkStatus}
                    onUndo={store.undo}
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
                    progress={store.progress}
                    settings={store.settings}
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
                      progress={store.progress}
                      settings={store.settings}
                      onBack={handleBackToDecks}
                      onMarkItem={handleMarkListItem}
                    />
                  </m.div>
                ) : null}
              </AnimatePresence>
              </div>

              <SettingsSheet
                open={settingsOpen}
                onClose={handleCloseSettings}
                bundle={bundle}
                activeDeck={screen === "study" ? activeDeck : null}
                settings={store.settings}
                onUpdateSettings={handleUpdateSettings}
                onJumpToSection={handleJumpToSection}
                onRestartDeck={handleRestartDeck}
                onResetAll={handleResetAll}
              />
            </div>
          </WordLookupProvider>
        ) : null}
      </LazyMotion>
    </MotionConfig>
  );
}
