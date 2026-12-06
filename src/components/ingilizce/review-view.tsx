"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Brain,
  Check,
  CheckCheck,
  Eye,
  Flame,
  RefreshCw,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { filterLexicon } from "@/lib/ingilizce/lexicon-loader";
import { speakText, stopSpeech } from "@/lib/ingilizce/speech";
import {
  isDueForReview,
  isLeech,
  isWeakItem,
  previewIntervals,
} from "@/lib/ingilizce/srs";
import {
  LEXICON_TRACKS,
  type EnglishSettings,
  type LexiconBundle,
  type LexiconItem,
  type MasteryStatus,
  type ProgressRecord,
  type SrsRating,
  type StudyFilter,
  type StudyMode,
  type UndoEntry,
} from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { SpeakButton } from "./audio-controls";
import {
  formatItemCode,
  splitHighlightedExample,
  STATUS_META,
  TRACK_PILL_CLASSES,
} from "./status-tokens";

export interface ReviewViewProps {
  bundle: LexiconBundle;
  progress: Record<string, ProgressRecord>;
  settings: EnglishSettings;
  filter: StudyFilter;
  undoStack: UndoEntry[];
  onFilterChange: (patch: Partial<StudyFilter>) => void;
  onApplySrsReview: (id: string, rating: SrsRating) => void;
  onSetStatus: (id: string, status: MasteryStatus) => void;
  onUndo: () => void;
  onSwitchMode: (mode: StudyMode) => void;
}

type ReviewSubMode = "fsrs" | "cram";

interface ReviewHistoryEntry {
  id: string;
  prevCursor: number;
  reinsertedAt?: number;
  mode: ReviewSubMode;
  action: "srs" | "status" | "cram-again" | "cram-pass";
}

interface ReviewSession {
  scopeKey: string;
  ids: string[];
  cursor: number;
  reviewedCount: number;
  cramPassedCount: number;
  history: ReviewHistoryEntry[];
  touched: boolean;
  builtWithProgressCount: number;
}

const TRACK_CHIPS: ReadonlyArray<{
  value: StudyFilter["track"];
  label: string;
}> = [
  { value: "ALL", label: "Tümü" },
  ...LEXICON_TRACKS.map((t) => ({ value: t, label: t })),
];

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
    return true;
  }
  return target.isContentEditable;
}

function vibrateShort(): void {
  if (
    typeof navigator !== "undefined" &&
    typeof navigator.vibrate === "function"
  ) {
    try {
      navigator.vibrate(10);
    } catch {
      // Ignore vibration API restrictions.
    }
  }
}

function makeScopeKey(
  subMode: ReviewSubMode,
  leechesOnly: boolean,
  filter: StudyFilter
): string {
  return [
    subMode,
    leechesOnly ? "leech" : "all",
    filter.track,
    filter.section,
    filter.particle,
    filter.trapGroup,
    filter.query.trim(),
  ].join("|");
}

function buildReviewQueue(
  scopedItems: LexiconItem[],
  progress: Record<string, ProgressRecord>,
  subMode: ReviewSubMode,
  leechesOnly: boolean,
  nowTs: number
): string[] {
  if (subMode === "fsrs") {
    const due = scopedItems.filter((item) => {
      const rec = progress[item.id];
      if (!isDueForReview(rec, nowTs)) return false;
      if (leechesOnly && !isLeech(rec)) return false;
      return true;
    });

    due.sort((a, b) => {
      const ra = progress[a.id];
      const rb = progress[b.id];
      const dueA = ra?.srs?.due ?? 0;
      const dueB = rb?.srs?.due ?? 0;
      if (dueA !== dueB) return dueA - dueB;
      return (rb?.srs?.lapses ?? 0) - (ra?.srs?.lapses ?? 0);
    });

    return due.map((item) => item.id);
  }

  // Cram mode (non-mutating): drills all weak items (or all leeches when leechesOnly is active)
  const pool = scopedItems.filter((item) => {
    const rec = progress[item.id];
    if (leechesOnly) {
      return isLeech(rec);
    }
    return isWeakItem(rec);
  });

  pool.sort((a, b) => {
    const ra = progress[a.id];
    const rb = progress[b.id];
    const rankA = ra?.status === "bilmiyorum" ? 0 : 1;
    const rankB = rb?.status === "bilmiyorum" ? 0 : 1;
    if (rankA !== rankB) return rankA - rankB;
    const lapseDiff = (rb?.srs?.lapses ?? 0) - (ra?.srs?.lapses ?? 0);
    if (lapseDiff !== 0) return lapseDiff;
    return (ra?.updatedAt ?? 0) - (rb?.updatedAt ?? 0);
  });

  return pool.map((item) => item.id);
}

function createReviewSession(
  scopedItems: LexiconItem[],
  progress: Record<string, ProgressRecord>,
  subMode: ReviewSubMode,
  leechesOnly: boolean,
  scopeKey: string,
  nowTs: number
): ReviewSession {
  return {
    scopeKey,
    ids: buildReviewQueue(scopedItems, progress, subMode, leechesOnly, nowTs),
    cursor: 0,
    reviewedCount: 0,
    cramPassedCount: 0,
    history: [],
    touched: false,
    builtWithProgressCount: Object.keys(progress).length,
  };
}

interface HighlightedSentenceProps {
  example: string;
  expr: string;
}

function HighlightedSentence({ example, expr }: HighlightedSentenceProps) {
  const parts = useMemo(
    () => splitHighlightedExample(example, expr),
    [example, expr]
  );

  if (!parts) {
    return <span>{example}</span>;
  }

  return (
    <span>
      {parts.before}
      <mark className="rounded bg-amber-500/18 px-1 py-0.5 font-semibold text-foreground underline decoration-amber-600/70 decoration-2 underline-offset-4 dark:bg-amber-400/20 dark:decoration-amber-400/80">
        {parts.match}
      </mark>
      {parts.after}
    </span>
  );
}

export function ReviewView({
  bundle,
  progress,
  settings,
  filter,
  undoStack,
  onFilterChange,
  onApplySrsReview,
  onSetStatus,
  onUndo,
  onSwitchMode,
}: ReviewViewProps) {
  const [subMode, setSubMode] = useState<ReviewSubMode>("fsrs");
  const [leechesOnly, setLeechesOnly] = useState(false);
  const [nowTs, setNowTs] = useState<number>(() => Date.now());
  const [revealedCardKey, setRevealedCardKey] = useState<string | null>(null);

  // Respect track/section/particle/trapGroup/query scope while ignoring triage-specific status filter.
  const scopedItems = useMemo(
    () =>
      filterLexicon(bundle, progress, {
        ...filter,
        status: "ALL",
      }),
    [bundle, progress, filter]
  );

  const scopeKey = makeScopeKey(subMode, leechesOnly, filter);
  const progressCount = Object.keys(progress).length;

  const [session, setSession] = useState<ReviewSession>(() =>
    createReviewSession(
      scopedItems,
      progress,
      subMode,
      leechesOnly,
      scopeKey,
      nowTs
    )
  );

  // Sync session when subMode/leechesOnly/filter changes, or once upon initial IDB hydration.
  const shouldRebuildForScope = session.scopeKey !== scopeKey;
  const shouldRebuildForHydration =
    !session.touched &&
    session.cursor === 0 &&
    session.builtWithProgressCount === 0 &&
    progressCount > 0;

  if (shouldRebuildForScope || shouldRebuildForHydration) {
    setSession(
      createReviewSession(
        scopedItems,
        progress,
        subMode,
        leechesOnly,
        scopeKey,
        nowTs
      )
    );
    setRevealedCardKey(null);
  }

  const itemById = useMemo(() => {
    const map = new Map<string, LexiconItem>();
    for (let i = 0; i < bundle.items.length; i += 1) {
      const it = bundle.items[i];
      map.set(it.id, it);
    }
    return map;
  }, [bundle.items]);

  // Live KPI metrics for active scope
  const kpis = useMemo(() => {
    let dueCount = 0;
    let weakCount = 0;
    let leechCount = 0;
    for (let i = 0; i < scopedItems.length; i += 1) {
      const rec = progress[scopedItems[i].id];
      if (!rec) continue;
      if (isWeakItem(rec)) weakCount += 1;
      if (isDueForReview(rec, nowTs)) dueCount += 1;
      if (isLeech(rec)) leechCount += 1;
    }
    return { dueCount, weakCount, leechCount };
  }, [scopedItems, progress, nowTs]);

  const currentId = session.ids[session.cursor];
  const currentItem = currentId ? itemById.get(currentId) : undefined;
  const currentRecord = currentItem ? progress[currentItem.id] : undefined;
  const currentStatus: MasteryStatus = currentRecord?.status ?? "none";

  const cardKey = currentItem ? `${subMode}-${currentItem.id}-${session.cursor}` : "";
  const isRevealed = Boolean(cardKey && revealedCardKey === cardKey);

  const intervals = useMemo(
    () => previewIntervals(currentRecord?.srs, nowTs),
    [currentRecord?.srs, nowTs]
  );

  // Auto-speak active headword when autoSpeak is enabled.
  useEffect(() => {
    if (!settings.autoSpeak || !currentItem) return;
    speakText(currentItem.w, {
      accent: settings.accent,
      rate: settings.rate,
    });
  }, [
    settings.autoSpeak,
    settings.accent,
    settings.rate,
    currentItem,
    session.cursor,
    subMode,
  ]);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const handleToggleReveal = useCallback(() => {
    if (!cardKey) return;
    setRevealedCardKey((prev) => (prev === cardKey ? null : cardKey));
  }, [cardKey]);

  const handleReveal = useCallback(() => {
    if (!cardKey) return;
    setRevealedCardKey(cardKey);
  }, [cardKey]);

  const handleRateFsrs = useCallback(
    (rating: SrsRating) => {
      if (!currentItem || subMode !== "fsrs") return;
      vibrateShort();
      setRevealedCardKey(null);
      setNowTs(Date.now());

      setSession((prev) => {
        const nextIds = [...prev.ids];
        let reinsertedAt: number | undefined;
        if (rating === 1) {
          // Re-insert 3 cards later in the current session queue so the user actively recalls it.
          reinsertedAt = Math.min(nextIds.length, prev.cursor + 4);
          nextIds.splice(reinsertedAt, 0, currentItem.id);
        }
        return {
          ...prev,
          ids: nextIds,
          cursor: Math.min(nextIds.length, prev.cursor + 1),
          reviewedCount: prev.reviewedCount + 1,
          history: [
            ...prev.history,
            {
              id: currentItem.id,
              prevCursor: prev.cursor,
              reinsertedAt,
              mode: "fsrs",
              action: "srs",
            },
          ],
          touched: true,
        };
      });

      onApplySrsReview(currentItem.id, rating);
    },
    [currentItem, subMode, onApplySrsReview]
  );

  const handleMarkActive = useCallback(() => {
    if (!currentItem || subMode !== "fsrs") return;
    vibrateShort();
    setRevealedCardKey(null);
    setSession((prev) => ({
      ...prev,
      cursor: Math.min(prev.ids.length, prev.cursor + 1),
      reviewedCount: prev.reviewedCount + 1,
      history: [
        ...prev.history,
        {
          id: currentItem.id,
          prevCursor: prev.cursor,
          mode: "fsrs",
          action: "status",
        },
      ],
      touched: true,
    }));
    onSetStatus(currentItem.id, "aktif");
  }, [currentItem, subMode, onSetStatus]);

  const handleCramDecision = useCallback(
    (passed: boolean) => {
      if (!currentItem || subMode !== "cram") return;
      vibrateShort();
      setRevealedCardKey(null);

      setSession((prev) => {
        const nextIds = [...prev.ids];
        let reinsertedAt: number | undefined;
        if (!passed) {
          reinsertedAt = Math.min(nextIds.length, prev.cursor + 4);
          nextIds.splice(reinsertedAt, 0, currentItem.id);
        }
        return {
          ...prev,
          ids: nextIds,
          cursor: Math.min(nextIds.length, prev.cursor + 1),
          cramPassedCount: passed
            ? prev.cramPassedCount + 1
            : prev.cramPassedCount,
          history: [
            ...prev.history,
            {
              id: currentItem.id,
              prevCursor: prev.cursor,
              reinsertedAt,
              mode: "cram",
              action: passed ? "cram-pass" : "cram-again",
            },
          ],
          touched: true,
        };
      });
    },
    [currentItem, subMode]
  );

  const canUndo =
    subMode === "cram"
      ? session.history.length > 0
      : undoStack.length > 0;

  const handleUndoAction = useCallback(() => {
    if (subMode === "cram") {
      if (session.history.length === 0) return;
      setRevealedCardKey(null);
      setSession((prev) => {
        if (prev.history.length === 0) return prev;
        const last = prev.history[prev.history.length - 1];
        const nextIds = [...prev.ids];
        if (
          last.reinsertedAt !== undefined &&
          last.reinsertedAt < nextIds.length &&
          nextIds[last.reinsertedAt] === last.id
        ) {
          nextIds.splice(last.reinsertedAt, 1);
        }
        return {
          ...prev,
          ids: nextIds,
          cursor: last.prevCursor,
          cramPassedCount:
            last.action === "cram-pass"
              ? Math.max(0, prev.cramPassedCount - 1)
              : prev.cramPassedCount,
          history: prev.history.slice(0, -1),
        };
      });
      return;
    }

    if (undoStack.length === 0) return;
    const topUndo = undoStack[undoStack.length - 1];
    onUndo();
    setRevealedCardKey(null);
    setNowTs(Date.now());

    setSession((prev) => {
      if (prev.history.length === 0) return prev;
      const last = prev.history[prev.history.length - 1];
      if (!topUndo || last.id !== topUndo.id) {
        return prev;
      }
      const nextIds = [...prev.ids];
      if (
        last.reinsertedAt !== undefined &&
        last.reinsertedAt < nextIds.length &&
        nextIds[last.reinsertedAt] === last.id
      ) {
        nextIds.splice(last.reinsertedAt, 1);
      }
      return {
        ...prev,
        ids: nextIds,
        cursor: last.prevCursor,
        reviewedCount: Math.max(0, prev.reviewedCount - 1),
        history: prev.history.slice(0, -1),
      };
    });
  }, [subMode, session.history.length, undoStack, onUndo]);

  const handleSwitchSubMode = (nextMode: ReviewSubMode) => {
    const freshNow = Date.now();
    setNowTs(freshNow);
    setSubMode(nextMode);
    setRevealedCardKey(null);
  };

  const handleRestartSession = () => {
    const freshNow = Date.now();
    setNowTs(freshNow);
    setRevealedCardKey(null);
    setSession(
      createReviewSession(
        scopedItems,
        progress,
        subMode,
        leechesOnly,
        scopeKey,
        freshNow
      )
    );
  };

  // Physical keyboard shortcuts: Space, Digit1..4, KeyA, KeyZ
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return;

      const isUndoCombo =
        (event.ctrlKey || event.metaKey) &&
        !event.altKey &&
        event.code === "KeyZ";
      if (isUndoCombo) {
        event.preventDefault();
        handleUndoAction();
        return;
      }

      if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }

      if (event.code === "KeyZ") {
        event.preventDefault();
        handleUndoAction();
        return;
      }

      if (!currentItem) return;

      if (event.code === "Space") {
        event.preventDefault();
        handleToggleReveal();
        return;
      }

      if (event.code === "KeyA") {
        event.preventDefault();
        if (event.shiftKey && currentItem.ex) {
          speakText(currentItem.ex, {
            accent: settings.accent,
            rate: settings.rate,
          });
        } else {
          speakText(currentItem.w, {
            accent: settings.accent,
            rate: settings.rate,
          });
        }
        return;
      }

      if (!isRevealed) return;

      if (subMode === "fsrs") {
        if (event.code === "Digit1") {
          event.preventDefault();
          handleRateFsrs(1);
        } else if (event.code === "Digit2") {
          event.preventDefault();
          handleRateFsrs(2);
        } else if (event.code === "Digit3") {
          event.preventDefault();
          handleRateFsrs(3);
        } else if (event.code === "Digit4") {
          event.preventDefault();
          handleRateFsrs(4);
        }
      } else {
        if (event.code === "Digit1" || event.code === "Digit2") {
          event.preventDefault();
          handleCramDecision(false);
        } else if (event.code === "Digit3" || event.code === "Digit4") {
          event.preventDefault();
          handleCramDecision(true);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    currentItem,
    handleCramDecision,
    handleRateFsrs,
    handleToggleReveal,
    handleUndoAction,
    isRevealed,
    settings.accent,
    settings.rate,
    subMode,
  ]);

  const remaining = Math.max(0, session.ids.length - session.cursor);
  const progressRatio =
    session.ids.length > 0
      ? Math.min(100, Math.round((session.cursor / session.ids.length) * 100))
      : 0;
  const isFinished =
    session.ids.length > 0 && session.cursor >= session.ids.length;

  const srsReps = currentRecord?.srs?.reps ?? 0;
  const srsDifficulty = (currentRecord?.srs?.difficulty ?? 5.5).toFixed(1);
  const srsLapses = currentRecord?.srs?.lapses ?? 0;
  const currentIsLeech = isLeech(currentRecord);

  const secondaryChip = currentItem
    ? currentItem.t === "PV" || currentItem.t === "GK" || currentItem.t === "ED"
      ? currentItem.s
      : (currentItem.p ?? `Bölüm ${currentItem.s}`)
    : "";

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Top control + KPI strip */}
      <div className="shrink-0 border-b border-border/75 bg-card/70 px-3 py-2.5 backdrop-blur-xs sm:px-5">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-2">
          {/* Row 1: Sub-mode segmented switcher + Takılanlar pill + KPI strip */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <div
                className="inline-flex items-center rounded-xl border border-border/80 bg-muted/65 p-0.5"
                role="tablist"
                aria-label="Tekrar modu seçimi"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={subMode === "fsrs"}
                  onClick={() => handleSwitchSubMode("fsrs")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors touch-manipulation select-none",
                    subMode === "fsrs"
                      ? "bg-card text-foreground shadow-2xs ring-1 ring-border/70"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Brain className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  <span>Akıllı Tekrar (FSRS)</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={subMode === "cram"}
                  onClick={() => handleSwitchSubMode("cram")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors touch-manipulation select-none",
                    subMode === "cram"
                      ? "bg-card text-foreground shadow-2xs ring-1 ring-border/70"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Flame className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                  <span>Pratik (Cram)</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setNowTs(Date.now());
                  setLeechesOnly((prev) => !prev);
                }}
                aria-pressed={leechesOnly}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium transition-colors touch-manipulation select-none",
                  leechesOnly
                    ? "border-rose-500/70 bg-rose-500/15 text-rose-800 dark:border-rose-400/60 dark:text-rose-200"
                    : "border-border/80 bg-background text-muted-foreground hover:text-foreground"
                )}
                title="4 veya daha fazla kez hata yapılan kartları süz"
              >
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Takılanlar</span>
                <span className="rounded-md bg-muted px-1.5 py-0.2 font-mono text-[10px] tabular-nums">
                  {kpis.leechCount}
                </span>
              </button>
            </div>

            {/* Compact KPI strip */}
            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/70 bg-amber-50/75 px-2 py-1 text-amber-900 tabular-nums dark:border-amber-500/30 dark:bg-amber-950/45 dark:text-amber-200">
                <span className="font-sans text-[11px] opacity-80">
                  Bugün Bekleyen
                </span>
                <strong>{kpis.dueCount}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-border/80 bg-muted/60 px-2 py-1 text-foreground tabular-nums">
                <span className="font-sans text-[11px] text-muted-foreground">
                  Zayıf Havuzu
                </span>
                <strong>{kpis.weakCount}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300/70 bg-rose-50/70 px-2 py-1 text-rose-800 tabular-nums dark:border-rose-500/30 dark:bg-rose-950/45 dark:text-rose-200">
                <span className="font-sans text-[11px] opacity-85">
                  Takılan (4+ hata)
                </span>
                <strong>{kpis.leechCount}</strong>
              </span>
            </div>
          </div>

          {/* Row 2: Compact track scope chips */}
          <div className="flex items-center justify-between gap-2">
            <div
              className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              role="group"
              aria-label="Tekrar seviye filtresi"
            >
              {TRACK_CHIPS.map((chip) => {
                const active = filter.track === chip.value;
                return (
                  <button
                    key={chip.value}
                    type="button"
                    onClick={() =>
                      onFilterChange({ track: chip.value, section: "ALL" })
                    }
                    aria-pressed={active}
                    className={cn(
                      "shrink-0 rounded-lg border px-2 py-0.5 font-mono text-[11px] font-medium transition-colors touch-manipulation select-none",
                      active
                        ? "border-amber-600/80 bg-amber-500/15 text-amber-900 dark:border-amber-400/70 dark:bg-amber-500/20 dark:text-amber-200"
                        : "border-border/70 bg-background/70 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>

            {subMode === "cram" ? (
              <span className="hidden shrink-0 rounded-lg border border-border/70 bg-muted/60 px-2 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block">
                FSRS takvimini değiştirmez
              </span>
            ) : null}
          </div>

          {/* Row 3: Thin crisp progress line */}
          <div className="flex items-center gap-3">
            <div
              className="h-1 flex-1 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuenow={progressRatio}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Tekrar oturumu ilerlemesi"
            >
              <div
                className={cn(
                  "h-full rounded-full transition-[width] duration-200",
                  subMode === "fsrs"
                    ? "bg-amber-600 dark:bg-amber-500"
                    : "bg-rose-600 dark:bg-rose-500"
                )}
                style={{ width: `${progressRatio}%` }}
              />
            </div>
            <div className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
              {session.ids.length > 0 ? (
                isFinished ? (
                  <span>Tamamlandı</span>
                ) : (
                  <span>
                    {Math.min(session.cursor + 1, session.ids.length)} /{" "}
                    {session.ids.length} · Kalan {remaining}
                  </span>
                )
              ) : (
                <span>0 bekleyen</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Center card arena */}
      <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden px-3 py-2 sm:px-6 sm:py-4">
        {currentItem ? (
          <div className="relative flex h-full w-full max-w-xl items-center justify-center">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={cardKey}
                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  transition: { duration: 0.16, ease: [0.22, 1, 0.36, 1] },
                }}
                exit={{
                  opacity: 0,
                  y: -10,
                  scale: 0.98,
                  transition: { duration: 0.13 },
                }}
                onClick={handleToggleReveal}
                role="region"
                aria-label={`Tekrar kartı: ${currentItem.w}`}
                className={cn(
                  "relative flex max-h-full w-full max-w-xl cursor-pointer flex-col overflow-hidden rounded-3xl border border-border/85 bg-card text-card-foreground select-none",
                  "shadow-sm dark:shadow-[0_24px_60px_-28px_rgba(0,0,0,0.9)]"
                )}
              >
                {/* Card top row */}
                <div className="flex shrink-0 items-center justify-between gap-2 px-5 pt-4 pb-2 sm:px-6 sm:pt-5">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-lg border px-2 py-0.5 font-mono text-[11px] font-semibold tracking-tight",
                        TRACK_PILL_CLASSES[currentItem.t]
                      )}
                    >
                      {formatItemCode(currentItem)}
                    </span>
                    <span className="max-w-[160px] truncate rounded-lg border border-border/70 bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground sm:max-w-[220px]">
                      {secondaryChip}
                    </span>
                    <span
                      className="inline-flex items-center rounded-lg border border-border/75 bg-background/80 px-2 py-0.5 font-mono text-[11px] text-muted-foreground tabular-nums"
                      title={`Tekrar sayısı: ${srsReps}, Zorluk: ${srsDifficulty}, Hata: ${srsLapses}`}
                    >
                      Tekrar: {srsReps} · Zorluk: {srsDifficulty}
                    </span>
                    {currentIsLeech ? (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-rose-400/60 bg-rose-500/12 px-2 py-0.5 font-mono text-[11px] font-semibold text-rose-800 dark:text-rose-200">
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        Takılan ({srsLapses})
                      </span>
                    ) : null}
                  </div>

                  <SpeakButton
                    text={currentItem.w}
                    accent={settings.accent}
                    rate={settings.rate}
                    size="md"
                    stopPropagation
                    ariaLabel={`${currentItem.w} telaffuzunu dinle`}
                  />
                </div>

                {/* Card scrollable body */}
                <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-y-contain px-5 pb-5 sm:px-6 sm:pb-6">
                  <div
                    className={cn(
                      "flex flex-col items-center justify-center text-center transition-all",
                      isRevealed ? "py-4 sm:py-5" : "my-auto py-8 sm:py-12"
                    )}
                  >
                    <h2 className="break-words text-[clamp(1.65rem,5vw,2.45rem)] font-bold leading-tight tracking-tight text-foreground">
                      {currentItem.w}
                    </h2>

                    {!isRevealed ? (
                      <div className="mt-6 flex flex-col items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-muted/55 px-3.5 py-1.5 text-xs font-medium text-muted-foreground">
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Önce zihninde hatırla, sonra cevabı aç (Space)
                        </span>
                        {currentStatus !== "none" ? (
                          <span
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[11px] font-medium",
                              STATUS_META[currentStatus].badgeClass
                            )}
                          >
                            <span
                              className={cn(
                                "h-1.5 w-1.5 rounded-full",
                                STATUS_META[currentStatus].dotClass
                              )}
                              aria-hidden="true"
                            />
                            {STATUS_META[currentStatus].label}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>

                  {isRevealed ? (
                    <div className="space-y-3.5 border-t border-border/75 pt-4">
                      <p className="text-center text-lg font-semibold leading-snug text-foreground sm:text-xl">
                        {currentItem.tr}
                      </p>

                      {currentItem.ex ? (
                        <div className="rounded-2xl border border-border/70 bg-muted/45 p-3.5 sm:p-4">
                          <div className="flex items-start justify-between gap-2.5">
                            <p className="text-sm leading-relaxed text-foreground sm:text-[15px]">
                              <HighlightedSentence
                                example={currentItem.ex}
                                expr={currentItem.w}
                              />
                            </p>
                            <SpeakButton
                              text={currentItem.ex}
                              accent={settings.accent}
                              rate={settings.rate}
                              size="sm"
                              stopPropagation
                              ariaLabel="Örnek cümleyi dinle"
                            />
                          </div>
                          {currentItem.ext ? (
                            <p className="mt-2 border-t border-border/50 pt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                              {currentItem.ext}
                            </p>
                          ) : null}
                        </div>
                      ) : null}

                      {currentItem.tip ? (
                        <div className="rounded-r-xl border-l-2 border-amber-500 bg-amber-500/8 px-3.5 py-2.5 text-xs leading-relaxed text-foreground/90 sm:text-sm dark:bg-amber-500/12">
                          <span className="mr-1.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                            Not:
                          </span>
                          {currentItem.tip}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        ) : (
          /* Clean Empty / Completed State */
          <div className="w-full max-w-lg rounded-3xl border border-border/85 bg-card p-6 text-card-foreground shadow-sm sm:p-8 dark:shadow-[0_24px_60px_-28px_rgba(0,0,0,0.9)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  {isFinished
                    ? subMode === "fsrs"
                      ? "Tekrar Oturumu Tamamlandı"
                      : "Pratik Turu Tamamlandı"
                    : subMode === "fsrs"
                      ? "Bugün Bekleyen Kart Yok"
                      : "Pratik Havuzu Boş"}
                </p>
                <h2 className="mt-1 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  {isFinished
                    ? subMode === "fsrs"
                      ? `${session.reviewedCount} kart FSRS ile güncellendi`
                      : `${session.cramPassedCount} kart pratik turundan geçti`
                    : leechesOnly
                      ? "Seçili kapsamda takılan kart bulunmuyor"
                      : subMode === "fsrs"
                        ? "Bugünkü tüm akıllı tekrarlar güncel"
                        : "Zayıf havuzunda bekleyen kayıt yok"}
                </h2>
              </div>

              {canUndo ? (
                <button
                  type="button"
                  onClick={handleUndoAction}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-border bg-muted/60 px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted touch-manipulation"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Geri Al
                </button>
              ) : null}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 font-mono">
              <div className="rounded-2xl border border-border/75 bg-muted/45 p-3">
                <div className="text-xl font-bold text-foreground tabular-nums">
                  {kpis.dueCount}
                </div>
                <div className="mt-0.5 font-sans text-[11px] text-muted-foreground">
                  Bugün Bekleyen
                </div>
              </div>
              <div className="rounded-2xl border border-border/75 bg-muted/45 p-3">
                <div className="text-xl font-bold text-foreground tabular-nums">
                  {kpis.weakCount}
                </div>
                <div className="mt-0.5 font-sans text-[11px] text-muted-foreground">
                  Zayıf Havuzu
                </div>
              </div>
              <div className="rounded-2xl border border-border/75 bg-muted/45 p-3">
                <div className="text-xl font-bold text-foreground tabular-nums">
                  {kpis.leechCount}
                </div>
                <div className="mt-0.5 font-sans text-[11px] text-muted-foreground">
                  Takılan (4+)
                </div>
              </div>
            </div>

            <p className="mt-4 text-sm text-muted-foreground">
              {kpis.weakCount > 0
                ? `Zayıf havuzunda toplam ${kpis.weakCount} kart bulunuyor. Takvimi bozmadan ekstra pratik yapabilir veya Hızlı Tarama ile yeni kelimeler ekleyebilirsin.`
                : "Henüz zayıf işaretlenmiş bir kartın yok. Hızlı Tarama sekmesinde bilmediğin veya emin olmadığın kelimeleri işaretlediğinde burada otomatik planlanır."}
            </p>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              {kpis.weakCount > 0 && subMode === "fsrs" ? (
                <button
                  type="button"
                  onClick={() => handleSwitchSubMode("cram")}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-amber-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-amber-700 active:scale-[0.99] touch-manipulation dark:bg-amber-500 dark:text-neutral-950 dark:hover:bg-amber-400"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Pratik Modu Başlat</span>
                </button>
              ) : subMode === "cram" && kpis.weakCount > 0 ? (
                <button
                  type="button"
                  onClick={handleRestartSession}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-amber-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-amber-700 active:scale-[0.99] touch-manipulation dark:bg-amber-500 dark:text-neutral-950 dark:hover:bg-amber-400"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>Pratik Turunu Yenile</span>
                </button>
              ) : null}

              {leechesOnly ? (
                <button
                  type="button"
                  onClick={() => setLeechesOnly(false)}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl border border-border bg-muted/70 px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted touch-manipulation"
                >
                  <span>Takılan Filtresini Kaldır</span>
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => onSwitchMode("triage")}
                className={cn(
                  "inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold transition-colors active:scale-[0.99] touch-manipulation",
                  kpis.weakCount === 0
                    ? "bg-amber-600 text-white hover:bg-amber-700 dark:bg-amber-500 dark:text-neutral-950 dark:hover:bg-amber-400"
                    : "border border-border bg-muted/70 text-foreground hover:bg-muted"
                )}
              >
                <span>Hızlı Taramaya Git</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom thumb-zone control dock */}
      <div className="mx-auto w-full max-w-xl shrink-0 px-3 pt-1.5 pb-3 sm:px-6 sm:pb-5">
        {/* Compact utility bar */}
        <div className="mb-2 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleUndoAction}
            disabled={!canUndo}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border/80 bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted/70 disabled:cursor-not-allowed disabled:opacity-45 touch-manipulation select-none"
            title="Son işlemi geri al (Z)"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Geri Al</span>
            <kbd className="hidden rounded border border-border/80 bg-muted px-1 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block">
              Z
            </kbd>
          </button>

          {currentItem && subMode === "fsrs" && isRevealed ? (
            <button
              type="button"
              onClick={handleMarkActive}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sky-300/80 bg-sky-50/75 px-3 text-xs font-medium text-sky-800 transition-colors hover:bg-sky-100/85 touch-manipulation select-none dark:border-sky-500/35 dark:bg-sky-950/45 dark:text-sky-200 dark:hover:bg-sky-950/70"
              title="Bu ifadeyi aktif kullanım seviyesine yükselt"
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Aktif İşaretle</span>
            </button>
          ) : (
            <span className="font-mono text-[11px] text-muted-foreground">
              {subMode === "fsrs"
                ? "Space: Aç · 1–4: Puanla · A: Dinle"
                : "Space: Aç · 1: Tekrar · 3: Geçti"}
            </span>
          )}
        </div>

        {/* Primary thumb-zone controls */}
        {!currentItem ? (
          <div className="h-[58px]" aria-hidden="true" />
        ) : !isRevealed ? (
          <button
            type="button"
            onClick={handleReveal}
            className="flex min-h-[58px] w-full items-center justify-center gap-2 rounded-2xl bg-amber-600 px-5 text-sm font-semibold text-white shadow-xs transition-all hover:bg-amber-700 active:scale-[0.99] touch-manipulation select-none dark:bg-amber-500 dark:text-neutral-950 dark:hover:bg-amber-400"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            <span>Cevabı Göster</span>
            <kbd className="hidden rounded-md bg-black/15 px-1.5 py-0.5 font-mono text-[11px] font-medium sm:inline-block dark:bg-black/15">
              Space
            </kbd>
          </button>
        ) : subMode === "fsrs" ? (
          <div
            className="grid grid-cols-4 gap-2"
            role="group"
            aria-label="FSRS tekrar puanlama butonları"
          >
            {(
              [
                {
                  rating: 1 as const,
                  title: "Tekrar",
                  keycap: "1",
                  interval: intervals[1].label,
                  toneClass: STATUS_META.bilmiyorum.buttonClass,
                },
                {
                  rating: 2 as const,
                  title: "Zor",
                  keycap: "2",
                  interval: intervals[2].label,
                  toneClass: STATUS_META["emin-degilim"].buttonClass,
                },
                {
                  rating: 3 as const,
                  title: "İyi",
                  keycap: "3",
                  interval: intervals[3].label,
                  toneClass: STATUS_META.biliyorum.buttonClass,
                },
                {
                  rating: 4 as const,
                  title: "Kolay",
                  keycap: "4",
                  interval: intervals[4].label,
                  toneClass: STATUS_META.aktif.buttonClass,
                },
              ] as const
            ).map(({ rating, title, keycap, interval, toneClass }) => (
              <button
                key={rating}
                type="button"
                onClick={() => handleRateFsrs(rating)}
                className={cn(
                  "relative flex min-h-[58px] flex-col items-center justify-center gap-0.5 rounded-2xl border px-1.5 py-2 text-center transition-all touch-manipulation select-none",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  toneClass
                )}
              >
                <span className="font-mono text-[11px] font-semibold leading-none opacity-85 tabular-nums">
                  {interval}
                </span>
                <span className="text-xs font-bold leading-tight sm:text-[13px]">
                  <span className="hidden font-mono font-medium opacity-70 sm:inline">
                    {keycap} ·{" "}
                  </span>
                  {title}
                </span>
              </button>
            ))}
          </div>
        ) : (
          /* Pratik (Cram) non-mutating buttons */
          <div
            className="grid grid-cols-2 gap-2.5"
            role="group"
            aria-label="Pratik modu değerlendirme butonları"
          >
            <button
              type="button"
              onClick={() => handleCramDecision(false)}
              className={cn(
                "flex min-h-[58px] items-center justify-center gap-2 rounded-2xl border px-4 text-sm font-semibold transition-all touch-manipulation select-none",
                STATUS_META.bilmiyorum.buttonClass
              )}
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>Tekrar Sor</span>
              <kbd className="hidden rounded border border-current/25 px-1.5 py-0.5 font-mono text-[10px] opacity-75 sm:inline-block">
                1
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => handleCramDecision(true)}
              className={cn(
                "flex min-h-[58px] items-center justify-center gap-2 rounded-2xl border px-4 text-sm font-semibold transition-all touch-manipulation select-none",
                STATUS_META.biliyorum.buttonClass
              )}
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Geçti</span>
              <kbd className="hidden rounded border border-current/25 px-1.5 py-0.5 font-mono text-[10px] opacity-75 sm:inline-block">
                3
              </kbd>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
