"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { findSectionStartCursor, isDeckId } from "@/lib/ingilizce/deck";
import { loadLexiconBundle } from "@/lib/ingilizce/lexicon-loader";
import { useEnglishStore } from "@/lib/ingilizce/storage";
import {
  exportProgressJson,
  formatUnknownForClipboard,
  parseProgressJson,
} from "@/lib/ingilizce/sync";
import type {
  DeckId,
  EnglishSettings,
  LexiconBundle,
  MasteryStatus,
} from "@/lib/ingilizce/types";
import { DeckList } from "./deck-list";
import { SettingsSheet } from "./settings-sheet";
import { StudyScreen } from "./study-screen";
import { WordList } from "./word-list";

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
  const [settingsOpen, setSettingsOpen] = useState(false);

  const store = useEnglishStore();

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

  const handleOpenDeck = useCallback((deckId: DeckId) => {
    setActiveDeck(deckId);
    setScreen("study");
    setSessionVersion((v) => v + 1);
    updateUrlDeckParam(deckId);
  }, []);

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
      store.updateSettings(patch);
      if (skipKnownChanged && screen === "study") {
        setSessionVersion((v) => v + 1);
      }
    },
    [screen, store]
  );

  const handleJumpToSection = useCallback(
    (section: string) => {
      if (!bundle || !activeDeck || activeDeck === "WEAK") return;
      const cursor = findSectionStartCursor(bundle, activeDeck, section);
      store.setDeckCursor(activeDeck, cursor);
      setSessionVersion((v) => v + 1);
    },
    [activeDeck, bundle, store]
  );

  const handleRestartDeck = useCallback(() => {
    if (!activeDeck) return;
    store.setDeckCursor(activeDeck, 0);
    setSessionVersion((v) => v + 1);
  }, [activeDeck, store]);

  const handleExportJson = useCallback(() => {
    const json = exportProgressJson(
      store.progress,
      store.settings,
      store.deckCursor
    );
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `ingilizce-yedek-${stamp}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success("Yedek indirildi.");
  }, [store.deckCursor, store.progress, store.settings]);

  const handleImportJsonFile = useCallback(
    (file: File) => {
      void file
        .text()
        .then((raw) => {
          const parsed = parseProgressJson(raw);
          const { added, updated } = store.mergeImportedProgress(
            parsed.progress,
            parsed.settings,
            parsed.deckCursor
          );
          if (screen === "study") {
            setSessionVersion((v) => v + 1);
          }
          toast.success(
            `Yedek birleştirildi (${added} yeni, ${updated} güncel).`
          );
        })
        .catch((err: unknown) => {
          toast.error(
            err instanceof Error ? err.message : "Yedek dosyası okunamadı."
          );
        });
    },
    [screen, store]
  );

  const handleCopyUnknown = useCallback(() => {
    if (!bundle) return;
    const text = formatUnknownForClipboard(bundle, store.progress);
    if (!text) {
      toast.info("Bilmiyorum olarak işaretlenmiş kart yok.");
      return;
    }
    if (
      typeof navigator !== "undefined" &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === "function"
    ) {
      void navigator.clipboard
        .writeText(text)
        .then(() => {
          toast.success("Bilmediklerim listesi panoya kopyalandı.");
        })
        .catch(() => {
          toast.error("Panoya kopyalanamadı.");
        });
    } else {
      toast.error("Bu tarayıcı pano kopyalamayı desteklemiyor.");
    }
  }, [bundle, store.progress]);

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
      <div className="flex h-full w-full flex-col items-center justify-center bg-background px-6 text-center">
        <p className="text-sm text-foreground">{loadError}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 inline-flex min-h-[48px] items-center justify-center rounded-xl border border-border bg-card px-5 text-sm font-medium text-foreground hover:bg-muted/70"
        >
          Yeniden dene
        </button>
      </div>
    );
  }

  if (!bundle || !store.hydrated) {
    return (
      <div
        data-testid="english-loading"
        className="flex h-full w-full items-center justify-center bg-background"
      >
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-border border-t-foreground" />
      </div>
    );
  }

  return (
    <div
      data-testid="english-app"
      className="h-full w-full overflow-hidden bg-background text-foreground"
    >
      {screen === "decks" ? (
        <DeckList
          bundle={bundle}
          progress={store.progress}
          onSelectDeck={handleOpenDeck}
          onOpenList={handleOpenList}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      ) : null}

      {screen === "study" && activeDeck ? (
        <StudyScreen
          key={`${activeDeck}:${sessionVersion}`}
          bundle={bundle}
          deckId={activeDeck}
          initialCursor={store.deckCursor[activeDeck] ?? 0}
          progress={store.progress}
          settings={store.settings}
          undoStack={store.undoStack}
          settingsOpen={settingsOpen}
          onBackToDecks={handleBackToDecks}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenWeakDeck={() => handleOpenDeck("WEAK")}
          onRestartDeck={handleRestartDeck}
          onCommitStatus={store.setStatus}
          onUndo={store.undo}
        />
      ) : null}

      {screen === "list" ? (
        <WordList
          bundle={bundle}
          progress={store.progress}
          settings={store.settings}
          onBack={handleBackToDecks}
          onMarkItem={handleMarkListItem}
        />
      ) : null}

      <SettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        bundle={bundle}
        activeDeck={screen === "study" ? activeDeck : null}
        settings={store.settings}
        onUpdateSettings={handleUpdateSettings}
        onJumpToSection={handleJumpToSection}
        onRestartDeck={handleRestartDeck}
        onExportJson={handleExportJson}
        onImportJsonFile={handleImportJsonFile}
        onCopyUnknown={handleCopyUnknown}
        onResetAll={handleResetAll}
      />
    </div>
  );
}
