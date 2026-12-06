"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, MoreHorizontal, RotateCcw, X } from "lucide-react";
import {
  buildDeckSession,
  computeSingleDeckCounts,
  getDeckMeta,
} from "@/lib/ingilizce/deck";
import { speakText, stopSpeech } from "@/lib/ingilizce/speech";
import type { CursorAdvanceOptions } from "@/lib/ingilizce/storage";
import type {
  DeckId,
  EnglishSettings,
  LexiconBundle,
  MasteryStatus,
  ProgressRecord,
  UndoEntry,
} from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { SwipeCard, type SwipeCardHandle } from "./swipe-card";

const numberFmt = new Intl.NumberFormat("tr-TR");

export interface StudyScreenProps {
  bundle: LexiconBundle;
  deckId: DeckId;
  initialCursor: number;
  progress: Record<string, ProgressRecord>;
  settings: EnglishSettings;
  undoStack: UndoEntry[];
  settingsOpen: boolean;
  onBackToDecks: () => void;
  onOpenSettings: () => void;
  onOpenWeakDeck: () => void;
  onRestartDeck: () => void;
  onCommitStatus: (
    id: string,
    status: Extract<MasteryStatus, "biliyorum" | "bilmiyorum">,
    cursorAdvance: CursorAdvanceOptions
  ) => void;
  onUndo: () => UndoEntry | undefined;
}

export function StudyScreen({
  bundle,
  deckId,
  initialCursor,
  progress,
  settings,
  undoStack,
  settingsOpen,
  onBackToDecks,
  onOpenSettings,
  onOpenWeakDeck,
  onRestartDeck,
  onCommitStatus,
  onUndo,
}: StudyScreenProps) {
  // Oturum kuyruğu deste açıldığında bir kez kurulur; işaretleme yapıldıkça kaymaz.
  const [session] = useState(() =>
    buildDeckSession(
      bundle,
      progress,
      deckId,
      initialCursor,
      settings.skipKnown
    )
  );
  const [queueIndex, setQueueIndex] = useState<number>(session.startIndex);
  const [manualReveal, setManualReveal] = useState<{
    key: string;
    value: boolean;
  } | null>(null);
  const swipeCardRef = useRef<SwipeCardHandle | null>(null);

  const deckMeta = useMemo(() => getDeckMeta(deckId), [deckId]);
  const currentEntry = session.queue[queueIndex];
  const nextEntry = session.queue[queueIndex + 1];
  const isFinished = queueIndex >= session.queue.length;

  const currentCardKey = currentEntry
    ? `${currentEntry.item.id}:${queueIndex}:${settings.revealImmediate ? "1" : "0"}`
    : "";
  const revealed =
    manualReveal && manualReveal.key === currentCardKey
      ? manualReveal.value
      : settings.revealImmediate;

  const toggleReveal = useCallback(() => {
    if (!currentCardKey) return;
    setManualReveal((prev) => {
      const currentValue =
        prev && prev.key === currentCardKey
          ? prev.value
          : settings.revealImmediate;
      return { key: currentCardKey, value: !currentValue };
    });
  }, [currentCardKey, settings.revealImmediate]);

  // Otomatik seslendir açıksa yeni kart gelince kelimeyi okur.
  useEffect(() => {
    if (!settings.autoSpeak || !currentEntry) return;
    speakText(currentEntry.item.w, {
      accent: settings.accent,
      rate: settings.rate,
    });
  }, [
    currentEntry,
    settings.accent,
    settings.autoSpeak,
    settings.rate,
  ]);

  // Ekrandan çıkarken aktif seslendirmeyi durdur.
  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const handleCommit = useCallback(
    (status: Extract<MasteryStatus, "biliyorum" | "bilmiyorum">) => {
      if (!currentEntry) return;
      stopSpeech();

      let prevCursor: number;
      let nextCursor: number;
      if (deckId === "WEAK") {
        // Bilmediklerim destesinde "biliyorum" yapılan kart sonraki açılışta listeden düşer.
        prevCursor = queueIndex;
        nextCursor = status === "biliyorum" ? queueIndex : queueIndex + 1;
      } else {
        prevCursor = currentEntry.deckIndex;
        nextCursor = nextEntry ? nextEntry.deckIndex : session.totalInDeck;
      }

      onCommitStatus(currentEntry.item.id, status, {
        deckId,
        prevCursor,
        nextCursor,
      });

      setQueueIndex((prev) => prev + 1);
      setManualReveal(null);
    },
    [
      currentEntry,
      deckId,
      nextEntry,
      onCommitStatus,
      queueIndex,
      session.totalInDeck,
    ]
  );

  const canUndo = useMemo(() => {
    if (queueIndex <= 0 || undoStack.length === 0) return false;
    const last = undoStack[undoStack.length - 1];
    return last.deckId === deckId;
  }, [deckId, queueIndex, undoStack]);

  const handleUndo = useCallback(() => {
    if (!canUndo) return;
    const undone = onUndo();
    if (!undone) return;
    stopSpeech();
    setQueueIndex((prev) => Math.max(0, prev - 1));
    setManualReveal(null);
  }, [canUndo, onUndo]);

  const triggerMark = useCallback(
    (status: Extract<MasteryStatus, "biliyorum" | "bilmiyorum">) => {
      if (isFinished) return;
      if (swipeCardRef.current) {
        swipeCardRef.current.triggerSwipe(status);
      } else {
        handleCommit(status);
      }
    },
    [handleCommit, isFinished]
  );

  // Masaüstü klavye kısayolları (e.code ile TR-Q, TR-F ve US klavyelerde aynı çalışır).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (settingsOpen) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.code === "ArrowLeft") {
        event.preventDefault();
        triggerMark("bilmiyorum");
      } else if (event.code === "ArrowRight") {
        event.preventDefault();
        triggerMark("biliyorum");
      } else if (event.code === "Space") {
        if (!isFinished) {
          event.preventDefault();
          toggleReveal();
        }
      } else if (event.code === "KeyZ") {
        event.preventDefault();
        handleUndo();
      } else if (event.code === "KeyA") {
        if (currentEntry) {
          event.preventDefault();
          speakText(currentEntry.item.w, {
            accent: settings.accent,
            rate: settings.rate,
          });
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    currentEntry,
    handleUndo,
    isFinished,
    settings.accent,
    settings.rate,
    settingsOpen,
    toggleReveal,
    triggerMark,
  ]);

  // Başlık konumu ve ilerleme çizgisi
  const positionCurrent = isFinished
    ? session.totalInDeck
    : deckId === "WEAK"
      ? queueIndex + 1
      : currentEntry
        ? currentEntry.deckIndex + 1
        : session.totalInDeck;

  const progressRatio =
    session.totalInDeck > 0
      ? Math.min(
          1,
          isFinished
            ? 1
            : (positionCurrent - 1) / Math.max(1, session.totalInDeck)
        )
      : 0;

  const summaryCounts = useMemo(
    () =>
      isFinished
        ? computeSingleDeckCounts(bundle, progress, deckId)
        : null,
    [bundle, deckId, isFinished, progress]
  );

  return (
    <div
      data-testid="study-screen"
      className="flex h-full w-full flex-col overflow-hidden bg-background"
    >
      {/* 48 px üst başlık */}
      <header className="flex h-12 shrink-0 items-center justify-between px-1.5 sm:px-3">
        <button
          type="button"
          data-testid="study-back-btn"
          onClick={onBackToDecks}
          aria-label="Destelere dön"
          className="inline-flex h-12 w-12 min-h-[48px] min-w-[48px] items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-muted/70 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </button>

        <div
          data-testid="study-position"
          className="truncate px-2 font-mono text-sm tabular-nums text-muted-foreground"
        >
          {session.totalInDeck > 0
            ? `${deckMeta.shortLabel} · ${numberFmt.format(positionCurrent)} / ${numberFmt.format(session.totalInDeck)}`
            : deckMeta.shortLabel}
        </div>

        <button
          type="button"
          data-testid="settings-open-btn"
          onClick={onOpenSettings}
          aria-label="Ayarlar"
          className="inline-flex h-12 w-12 min-h-[48px] min-w-[48px] items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-muted/70 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      {/* 2 px ilerleme çizgisi */}
      <div className="h-[2px] w-full shrink-0 bg-border/60">
        <div
          className="h-full bg-amber-600 transition-[width] duration-200 dark:bg-amber-500"
          style={{ width: `${Math.round(progressRatio * 100)}%` }}
        />
      </div>

      {/* Orta alan: kart yığını veya deste sonu */}
      <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden px-4 py-4 sm:px-6 sm:py-6">
        {isFinished ? (
          <div
            data-testid="study-finished"
            className="mx-auto flex w-full max-w-[420px] flex-col items-center rounded-2xl border border-border bg-card px-6 py-10 text-center"
          >
            <h2 className="text-xl font-semibold text-foreground">
              {deckMeta.shortLabel} bitti.
            </h2>
            {summaryCounts && deckId !== "WEAK" ? (
              <p className="mt-2 font-mono text-sm tabular-nums text-muted-foreground">
                {numberFmt.format(summaryCounts.known)} biliyorum ·{" "}
                {numberFmt.format(summaryCounts.unknown)} bilmiyorum
              </p>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">
                {session.totalInDeck === 0
                  ? "Bu destede çalışılacak kart yok."
                  : "Bu turdaki tüm kartlar tamamlandı."}
              </p>
            )}

            <div className="mt-7 flex w-full flex-col gap-2.5 sm:flex-row sm:justify-center">
              {deckId !== "WEAK" && summaryCounts && summaryCounts.unknown > 0 ? (
                <button
                  type="button"
                  onClick={onOpenWeakDeck}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-border bg-foreground px-5 text-sm font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Bilmediklerimi çalış
                </button>
              ) : session.totalInDeck > 0 ? (
                <button
                  type="button"
                  onClick={onRestartDeck}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-border bg-foreground px-5 text-sm font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Baştan başla
                </button>
              ) : null}

              <button
                type="button"
                onClick={onBackToDecks}
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Desteler
              </button>
            </div>
          </div>
        ) : currentEntry ? (
          <div className="h-full max-h-[560px] w-full max-w-[520px]">
            <SwipeCard
              ref={swipeCardRef}
              key={`${deckId}:${currentEntry.item.id}:${queueIndex}`}
              item={currentEntry.item}
              nextItem={nextEntry?.item}
              revealed={revealed}
              onToggleReveal={toggleReveal}
              onSwipeCommit={handleCommit}
              accent={settings.accent}
              rate={settings.rate}
            />
          </div>
        ) : null}
      </div>

      {/* Alt 3 düğme: 56 px, safe-area-inset-bottom payı ile */}
      <footer className="shrink-0 px-6 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex w-full max-w-[340px] items-center justify-between">
          <button
            type="button"
            data-testid="btn-unknown"
            disabled={isFinished}
            onClick={() => triggerMark("bilmiyorum")}
            aria-label="Bilmiyorum"
            title="Bilmiyorum (←)"
            className={cn(
              "inline-flex h-14 w-14 min-h-[56px] min-w-[56px] items-center justify-center rounded-full border border-rose-300/80 bg-card text-rose-600 transition-colors touch-manipulation select-none",
              "hover:border-rose-500 hover:bg-rose-50 active:scale-95",
              "dark:border-rose-500/35 dark:text-rose-400 dark:hover:border-rose-400/70 dark:hover:bg-rose-950/40",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              "disabled:pointer-events-none disabled:opacity-35"
            )}
          >
            <X className="h-6 w-6" aria-hidden="true" />
          </button>

          <button
            type="button"
            data-testid="btn-undo"
            disabled={!canUndo}
            onClick={handleUndo}
            aria-label="Geri al"
            title="Geri al (Z)"
            className={cn(
              "inline-flex h-12 w-12 min-h-[48px] min-w-[48px] items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors touch-manipulation select-none",
              "hover:bg-muted/70 hover:text-foreground active:scale-95",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              "disabled:pointer-events-none disabled:opacity-30"
            )}
          >
            <RotateCcw className="h-5 w-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            data-testid="btn-known"
            disabled={isFinished}
            onClick={() => triggerMark("biliyorum")}
            aria-label="Biliyorum"
            title="Biliyorum (→)"
            className={cn(
              "inline-flex h-14 w-14 min-h-[56px] min-w-[56px] items-center justify-center rounded-full border border-emerald-300/80 bg-card text-emerald-600 transition-colors touch-manipulation select-none",
              "hover:border-emerald-500 hover:bg-emerald-50 active:scale-95",
              "dark:border-emerald-500/35 dark:text-emerald-400 dark:hover:border-emerald-400/70 dark:hover:bg-emerald-950/40",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              "disabled:pointer-events-none disabled:opacity-35"
            )}
          >
            <Check className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>
      </footer>
    </div>
  );
}
