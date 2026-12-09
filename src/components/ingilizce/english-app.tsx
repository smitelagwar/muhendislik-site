"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  findSectionStartCursor,
  isDeckId,
  nextShuffleSeed,
} from "@/lib/ingilizce/deck";
import { loadLexiconBundle } from "@/lib/ingilizce/lexicon-loader";
import { SCREEN_TRANSITION } from "@/lib/ingilizce/motion-presets";
import { configureSpeechPreferences } from "@/lib/ingilizce/speech";
import { useEnglishStore } from "@/lib/ingilizce/storage";
import {
  applyThemeToDocument,
  resolveEffectiveTheme,
  subscribeSystemTheme,
  type ResolvedTheme,
} from "@/lib/ingilizce/theme";
import type {
  CardDirection,
  DeckId,
  DeckOrder,
  EnglishSettings,
  LexiconBundle,
  MasteryStatus,
} from "@/lib/ingilizce/types";
import { DeckList } from "./deck-list";
import { FreshStartLoader } from "./fresh-start-loader";
import { OfflineBanner } from "./pwa-controls";
import { SettingsSheet } from "./settings-sheet";
import { StudyScreen } from "./study-screen";
import { WordList } from "./word-list";
import { WordLookupProvider } from "./word-lookup-popover";

type ScreenMode = "decks" | "study" | "list";

function updateUrlDeckParam(deckId: DeckId | null): void {
  if (typeof window === "undefined") return;
  try {
    const url = new URL(window.location.href);
    if (deckId) {
      url.searchParams.set("deck", deckId);
    } else {
      url.searchParams.delete("deck");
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
  const [activeDeck, setActiveDeck] = useState<DeckId | null>(null);
  const [sessionVersion, setSessionVersion] = useState(0);
  const [shuffleSeed, setShuffleSeed] = useState<number>(1);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(true);
  const { resolvedTheme: nextResolvedTheme, setTheme: setNextTheme } = useTheme();
  const setNextThemeRef = useRef(setNextTheme);
  const lastSyncedThemeRef = useRef<ResolvedTheme | null>(null);
  const prevNextResolvedThemeRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    setNextThemeRef.current = setNextTheme;
  }, [setNextTheme]);

  const store = useEnglishStore();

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
          const paramDeck = new URLSearchParams(window.location.search).get(
            "deck"
          );
          if (isDeckId(paramDeck)) {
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
      if (store.settings.order === "shuffle") {
        setShuffleSeed((prev) => nextShuffleSeed(prev));
      }
      setActiveDeck(deckId);
      setScreen("study");
      setSessionVersion((v) => v + 1);
      updateUrlDeckParam(deckId);
    },
    [store.settings.order]
  );

  const handleBackToDecks = useCallback(() => {
    setScreen("decks");
    setActiveDeck(null);
    updateUrlDeckParam(null);
  }, []);

  const handleOpenList = useCallback(() => {
    setScreen("list");
    setActiveDeck(null);
    updateUrlDeckParam(null);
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
      <FreshStartLoader ready={isAppReady} totalWords={bundle?.total} />

      {isAppReady && bundle ? (
        <WordLookupProvider bundle={bundle}>
          <div
            data-testid="english-app"
            className="app-atmosphere relative flex h-full w-full flex-col overflow-hidden text-foreground"
          >
            <OfflineBanner />
            <div className="relative min-h-0 flex-1 overflow-hidden">
            <AnimatePresence mode="wait" initial={false}>
              {screen === "decks" ? (
                <motion.div
                  key="screen-decks"
                  initial={{ opacity: 0, scale: 0.988, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.992, y: -6 }}
                  transition={SCREEN_TRANSITION}
                  className="h-full w-full"
                >
                  <DeckList
                    bundle={bundle}
                    progress={store.progress}
                    direction={store.settings.direction}
                    order={store.settings.order}
                    resolvedTheme={resolvedTheme}
                    onToggleTheme={handleQuickToggleTheme}
                    onChangeDirection={handleChangeDirection}
                    onChangeOrder={handleChangeOrder}
                    onSelectDeck={handleOpenDeck}
                    onOpenList={handleOpenList}
                    onOpenSettings={() => setSettingsOpen(true)}
                  />
                </motion.div>
              ) : null}

              {screen === "study" && activeDeck ? (
                <motion.div
                  key={`screen-study-${activeDeck}`}
                  initial={{ opacity: 0, scale: 0.986, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.99, y: -6 }}
                  transition={SCREEN_TRANSITION}
                  className="h-full w-full"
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
                    onOpenSettings={() => setSettingsOpen(true)}
                    onOpenWeakDeck={() => handleOpenDeck("WEAK")}
                    onRestartDeck={handleRestartDeck}
                    onToggleDirection={handleToggleDirection}
                    onToggleOrder={handleToggleOrder}
                    onReshuffle={handleReshuffle}
                    onCommitStatus={store.setStatus}
                    onUndo={store.undo}
                  />
                </motion.div>
              ) : null}

              {screen === "list" ? (
                <motion.div
                  key="screen-list"
                  initial={{ opacity: 0, scale: 0.986, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.99, y: -6 }}
                  transition={SCREEN_TRANSITION}
                  className="h-full w-full"
                >
                  <WordList
                    bundle={bundle}
                    progress={store.progress}
                    settings={store.settings}
                    onBack={handleBackToDecks}
                    onMarkItem={handleMarkListItem}
                  />
                </motion.div>
              ) : null}
            </AnimatePresence>
            </div>

            <SettingsSheet
              open={settingsOpen}
              onClose={() => setSettingsOpen(false)}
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
    </MotionConfig>
  );
}
