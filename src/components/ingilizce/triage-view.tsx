"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
  type PanInfo,
} from "framer-motion";
import {
  ArrowRight,
  Check,
  CheckCheck,
  Eye,
  EyeOff,
  HelpCircle,
  RotateCcw,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  filterLexicon,
  TRAP_GUIDES,
} from "@/lib/ingilizce/lexicon-loader";
import { speakText, stopSpeech } from "@/lib/ingilizce/speech";
import {
  LEXICON_TRACKS,
  type EnglishSettings,
  type LexiconBundle,
  type LexiconItem,
  type LexiconTrack,
  type MasteryStatus,
  type ProgressRecord,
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

export interface TriageViewProps {
  bundle: LexiconBundle;
  progress: Record<string, ProgressRecord>;
  settings: EnglishSettings;
  filter: StudyFilter;
  undoStack: UndoEntry[];
  onFilterChange: (patch: Partial<StudyFilter>) => void;
  onResetFilter: () => void;
  onSetStatus: (id: string, status: MasteryStatus) => void;
  onUndo: () => void;
  onUpdateSettings: (patch: Partial<EnglishSettings>) => void;
  onSwitchMode: (mode: StudyMode) => void;
}

type ExitDirection = "left" | "right" | "up" | "skip" | "none";

interface SessionCounts {
  bilmiyorum: number;
  "emin-degilim": number;
  biliyorum: number;
  aktif: number;
}

interface SessionDecision {
  id: string;
  status: MasteryStatus;
  prevCursor: number;
}

interface TriageSession {
  filterKey: string;
  ids: string[];
  cursor: number;
  totalPoolAtStart: number;
  counts: SessionCounts;
  history: SessionDecision[];
  seenIds: string[];
  touched: boolean;
  builtWithProgressCount: number;
}

const EMPTY_COUNTS: SessionCounts = {
  bilmiyorum: 0,
  "emin-degilim": 0,
  biliyorum: 0,
  aktif: 0,
};

const TRACK_CHIPS: ReadonlyArray<{
  value: StudyFilter["track"];
  label: string;
}> = [
  { value: "ALL", label: "Tümü" },
  ...LEXICON_TRACKS.map((t) => ({ value: t, label: t })),
];

const STATUS_QUICK_OPTIONS: ReadonlyArray<{
  value: StudyFilter["status"];
  label: string;
}> = [
  { value: "none", label: "Bakılmadı" },
  { value: "WEAK", label: "Zayıf" },
  { value: "ALL", label: "Tümü" },
];

const BATCH_OPTIONS: ReadonlyArray<{ value: 20 | 50 | 0; label: string }> = [
  { value: 20, label: "20" },
  { value: 50, label: "50" },
  { value: 0, label: "∞" },
];

function isConcreteTrack(track: StudyFilter["track"]): track is LexiconTrack {
  return (LEXICON_TRACKS as readonly string[]).includes(track);
}

function makeFilterKey(filter: StudyFilter, batchSize: 20 | 50 | 0): string {
  return [
    filter.track,
    filter.status,
    filter.section,
    filter.particle,
    filter.trapGroup,
    filter.query.trim(),
    String(batchSize),
  ].join("|");
}

function buildTriageSession(
  bundle: LexiconBundle,
  progress: Record<string, ProgressRecord>,
  filter: StudyFilter,
  batchSize: 20 | 50 | 0,
  filterKey: string,
  excludeIds?: ReadonlySet<string>
): TriageSession {
  const matched = filterLexicon(bundle, progress, filter);
  let candidates = matched;

  if (excludeIds && excludeIds.size > 0) {
    const unseen = matched.filter((item) => !excludeIds.has(item.id));
    if (unseen.length > 0) {
      candidates = unseen;
    }
  }

  const sliced =
    batchSize > 0 ? candidates.slice(0, batchSize) : candidates;

  return {
    filterKey,
    ids: sliced.map((item) => item.id),
    cursor: 0,
    totalPoolAtStart: matched.length,
    counts: { ...EMPTY_COUNTS },
    history: [],
    seenIds: excludeIds ? Array.from(excludeIds) : [],
    touched: false,
    builtWithProgressCount: Object.keys(progress).length,
  };
}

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

interface SwipeableCardProps {
  item: LexiconItem;
  currentStatus: MasteryStatus;
  isRevealed: boolean;
  accent: "en-US" | "en-GB";
  rate: 0.75 | 1;
  onToggleReveal: () => void;
  onCommitSwipe: (status: MasteryStatus, dir: ExitDirection) => void;
}

const CARD_VARIANTS = {
  initial: {
    opacity: 0,
    scale: 0.97,
    y: 10,
  },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.17, ease: [0.22, 1, 0.36, 1] as const },
  },
  exit: (dir: ExitDirection) => {
    if (dir === "right") {
      return {
        x: 240,
        opacity: 0,
        rotate: 9,
        transition: { duration: 0.16, ease: "easeIn" as const },
      };
    }
    if (dir === "left") {
      return {
        x: -240,
        opacity: 0,
        rotate: -9,
        transition: { duration: 0.16, ease: "easeIn" as const },
      };
    }
    if (dir === "up") {
      return {
        y: -170,
        opacity: 0,
        transition: { duration: 0.16, ease: "easeIn" as const },
      };
    }
    if (dir === "skip") {
      return {
        x: -44,
        opacity: 0,
        transition: { duration: 0.14, ease: "easeIn" as const },
      };
    }
    return {
      opacity: 0,
      scale: 0.98,
      transition: { duration: 0.12 },
    };
  },
};

function SwipeableTriageCard({
  item,
  currentStatus,
  isRevealed,
  accent,
  rate,
  onToggleReveal,
  onCommitSwipe,
}: SwipeableCardProps) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useTransform(x, [-220, 0, 220], [-9, 0, 9]);

  const rightStampOpacity = useTransform(x, [26, 95], [0, 1]);
  const leftStampOpacity = useTransform(x, [-26, -95], [0, 1]);
  const upStampOpacity = useTransform([x, y], (latest: number[]) => {
    const lx = latest[0] ?? 0;
    const ly = latest[1] ?? 0;
    if (Math.abs(lx) > 85 || ly >= -22) return 0;
    return Math.min(1, (-ly - 22) / 58);
  });

  const didDragRef = useRef(false);
  const detailScrollRef = useRef<HTMLDivElement | null>(null);

  const handleDragStart = () => {
    didDragRef.current = false;
  };

  const handleDrag = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (Math.hypot(info.offset.x, info.offset.y) > 8) {
      didDragRef.current = true;
    }
  };

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    const { x: ox, y: oy } = info.offset;
    const absX = Math.abs(ox);
    const absY = Math.abs(oy);

    if (ox > 95 && absX >= absY * 0.8) {
      vibrateShort();
      onCommitSwipe("biliyorum", "right");
      return;
    }
    if (ox < -95 && absX >= absY * 0.8) {
      vibrateShort();
      onCommitSwipe("bilmiyorum", "left");
      return;
    }
    if (oy < -80 && absX < 95) {
      vibrateShort();
      onCommitSwipe("emin-degilim", "up");
      return;
    }
  };

  const handleCardClick = () => {
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }
    onToggleReveal();
  };

  const handleDetailPointerDownCapture = (
    event: ReactPointerEvent<HTMLDivElement>
  ) => {
    const el = detailScrollRef.current;
    if (el && el.scrollHeight > el.clientHeight + 2) {
      event.stopPropagation();
    }
  };

  const statusMeta = STATUS_META[currentStatus];
  const secondaryChip =
    item.t === "PV" || item.t === "GK" || item.t === "ED"
      ? item.s
      : item.p ?? `Bölüm ${item.s}`;

  return (
    <motion.div
      variants={CARD_VARIANTS}
      initial="initial"
      animate="animate"
      exit="exit"
      drag
      dragElastic={0.18}
      dragSnapToOrigin
      dragMomentum={false}
      onDragStart={handleDragStart}
      onDrag={handleDrag}
      onDragEnd={handleDragEnd}
      onClick={handleCardClick}
      style={{ x, y, rotate, touchAction: "none" }}
      className={cn(
        "relative flex w-full max-w-xl max-h-full cursor-grab flex-col overflow-hidden rounded-3xl border border-border/85 bg-card text-card-foreground select-none active:cursor-grabbing",
        "shadow-sm dark:shadow-[0_24px_60px_-28px_rgba(0,0,0,0.9)]"
      )}
      role="region"
      aria-label={`Kelime kartı: ${item.w}`}
    >
      {/* Directional drag stamps */}
      <motion.div
        style={{ opacity: rightStampOpacity }}
        className="pointer-events-none absolute top-5 left-5 z-20 -rotate-8 rounded-xl border-2 border-emerald-600 bg-emerald-50/95 px-3 py-1 font-mono text-xs font-bold tracking-wider text-emerald-800 shadow-xs dark:border-emerald-400 dark:bg-emerald-950/95 dark:text-emerald-200"
        aria-hidden="true"
      >
        BİLİYORUM
      </motion.div>

      <motion.div
        style={{ opacity: leftStampOpacity }}
        className="pointer-events-none absolute top-5 right-5 z-20 rotate-8 rounded-xl border-2 border-rose-600 bg-rose-50/95 px-3 py-1 font-mono text-xs font-bold tracking-wider text-rose-800 shadow-xs dark:border-rose-400 dark:bg-rose-950/95 dark:text-rose-200"
        aria-hidden="true"
      >
        BİLMİYORUM
      </motion.div>

      <motion.div
        style={{ opacity: upStampOpacity }}
        className="pointer-events-none absolute bottom-5 left-1/2 z-20 -translate-x-1/2 rounded-xl border-2 border-amber-600 bg-amber-50/95 px-3 py-1 font-mono text-xs font-bold tracking-wider text-amber-900 shadow-xs dark:border-amber-400 dark:bg-amber-950/95 dark:text-amber-200"
        aria-hidden="true"
      >
        EMİN DEĞİLİM
      </motion.div>

      {/* Card header */}
      <div className="flex shrink-0 items-center justify-between gap-2 px-5 pt-4 pb-2 sm:px-6 sm:pt-5">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span
            className={cn(
              "inline-flex items-center rounded-lg border px-2 py-0.5 font-mono text-[11px] font-semibold tracking-tight",
              TRACK_PILL_CLASSES[item.t]
            )}
          >
            {formatItemCode(item)}
          </span>
          <span className="max-w-[190px] truncate rounded-lg border border-border/70 bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground sm:max-w-[260px]">
            {secondaryChip}
          </span>
          {item.pt ? (
            <span className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[11px] font-semibold uppercase text-amber-800 dark:border-amber-500/35 dark:text-amber-300">
              +{item.pt}
            </span>
          ) : null}
          {currentStatus !== "none" ? (
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[11px] font-medium",
                statusMeta.badgeClass
              )}
              title={`Mevcut durum: ${statusMeta.label}`}
            >
              <span
                className={cn("h-1.5 w-1.5 rounded-full", statusMeta.dotClass)}
                aria-hidden="true"
              />
              {statusMeta.shortLabel}
            </span>
          ) : null}
        </div>

        <SpeakButton
          text={item.w}
          accent={accent}
          rate={rate}
          size="md"
          stopPropagation
          ariaLabel={`${item.w} telaffuzunu dinle`}
        />
      </div>

      {/* Scrollable body */}
      <div
        ref={detailScrollRef}
        onPointerDownCapture={handleDetailPointerDownCapture}
        className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-y-contain px-5 pb-5 sm:px-6 sm:pb-6"
      >
        <div
          className={cn(
            "flex flex-col items-center justify-center text-center transition-all",
            isRevealed ? "py-4 sm:py-5" : "my-auto py-8 sm:py-12"
          )}
        >
          <h2 className="break-words text-[clamp(1.65rem,5vw,2.45rem)] font-bold leading-tight tracking-tight text-foreground">
            {item.w}
          </h2>

          {!isRevealed ? (
            <div className="mt-6 flex flex-col items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-muted/55 px-3.5 py-1.5 text-xs font-medium text-muted-foreground">
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Anlamı görmek için karta dokun veya Space&apos;e bas
              </span>
              <span className="font-mono text-[10px] tracking-wide text-muted-foreground/75">
                ← Bilmiyorum · ↑ Emin Değilim · Biliyorum →
              </span>
            </div>
          ) : null}
        </div>

        {isRevealed ? (
          <div className="space-y-3.5 border-t border-border/75 pt-4">
            <p className="text-center text-lg font-semibold leading-snug text-foreground sm:text-xl">
              {item.tr}
            </p>

            {item.ex ? (
              <div className="rounded-2xl border border-border/70 bg-muted/45 p-3.5 sm:p-4">
                <div className="flex items-start justify-between gap-2.5">
                  <p className="text-sm leading-relaxed text-foreground sm:text-[15px]">
                    <HighlightedSentence example={item.ex} expr={item.w} />
                  </p>
                  <SpeakButton
                    text={item.ex}
                    accent={accent}
                    rate={rate}
                    size="sm"
                    stopPropagation
                    ariaLabel="Örnek cümleyi dinle"
                  />
                </div>
                {item.ext ? (
                  <p className="mt-2 border-t border-border/50 pt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {item.ext}
                  </p>
                ) : null}
              </div>
            ) : null}

            {item.tip ? (
              <div className="rounded-r-xl border-l-2 border-amber-500 bg-amber-500/8 px-3.5 py-2.5 text-xs leading-relaxed text-foreground/90 sm:text-sm dark:bg-amber-500/12">
                <span className="mr-1.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                  Not:
                </span>
                {item.tip}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </motion.div>
  );
}

export function TriageView({
  bundle,
  progress,
  settings,
  filter,
  undoStack,
  onFilterChange,
  onResetFilter,
  onSetStatus,
  onUndo,
  onUpdateSettings,
  onSwitchMode,
}: TriageViewProps) {
  const filterKey = makeFilterKey(filter, settings.batchSize);
  const progressCount = Object.keys(progress).length;

  const [session, setSession] = useState<TriageSession>(() =>
    buildTriageSession(bundle, progress, filter, settings.batchSize, filterKey)
  );
  const [exitDir, setExitDir] = useState<ExitDirection>("none");
  const [manualReveal, setManualReveal] = useState<{
    cardKey: string;
    open: boolean;
  } | null>(null);

  // Sync session when filter/batchSize changes, or once when persisted progress hydrates before user touches a card.
  const shouldRebuildForFilter = session.filterKey !== filterKey;
  const shouldRebuildForHydration =
    !session.touched &&
    session.cursor === 0 &&
    session.builtWithProgressCount === 0 &&
    progressCount > 0;

  if (shouldRebuildForFilter || shouldRebuildForHydration) {
    const next = buildTriageSession(
      bundle,
      progress,
      filter,
      settings.batchSize,
      filterKey
    );
    setSession(next);
    setManualReveal(null);
    setExitDir("none");
  }

  const itemById = useMemo(() => {
    const map = new Map<string, LexiconItem>();
    for (let i = 0; i < bundle.items.length; i += 1) {
      const it = bundle.items[i];
      map.set(it.id, it);
    }
    return map;
  }, [bundle.items]);

  const currentId = session.ids[session.cursor];
  const currentItem = currentId ? itemById.get(currentId) : undefined;
  const currentStatus: MasteryStatus = currentItem
    ? (progress[currentItem.id]?.status ?? "none")
    : "none";

  const cardKey = currentItem ? `${currentItem.id}-${session.cursor}` : "";
  const isRevealed =
    manualReveal && manualReveal.cardKey === cardKey
      ? manualReveal.open
      : settings.revealImmediate;

  const isBatchComplete =
    session.ids.length > 0 && session.cursor >= session.ids.length;
  const isEmptyPool = session.ids.length === 0;

  const nextPoolCount = useMemo(() => {
    if (!isBatchComplete) return 0;
    return filterLexicon(bundle, progress, filter).length;
  }, [isBatchComplete, bundle, progress, filter]);

  const trapGuideTitle = useMemo(() => {
    if (!filter.trapGroup) return "";
    return (
      TRAP_GUIDES.find((g) => g.id === filter.trapGroup)?.title ??
      filter.trapGroup
    );
  }, [filter.trapGroup]);

  const activeSections = isConcreteTrack(filter.track)
    ? (bundle.sections[filter.track] ?? [])
    : [];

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
  ]);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const handleToggleReveal = useCallback(() => {
    if (!cardKey) return;
    setManualReveal({ cardKey, open: !isRevealed });
  }, [cardKey, isRevealed]);

  const handleDecide = useCallback(
    (status: MasteryStatus, direction?: ExitDirection) => {
      if (!currentItem) return;
      const dir: ExitDirection =
        direction ??
        (status === "bilmiyorum"
          ? "left"
          : status === "emin-degilim"
            ? "up"
            : "right");

      setExitDir(dir);
      setManualReveal(null);

      setSession((prev) => {
        const nextCounts = { ...prev.counts };
        if (
          status === "bilmiyorum" ||
          status === "emin-degilim" ||
          status === "biliyorum" ||
          status === "aktif"
        ) {
          nextCounts[status] += 1;
        }
        return {
          ...prev,
          cursor: Math.min(prev.ids.length, prev.cursor + 1),
          counts: nextCounts,
          history: [
            ...prev.history,
            { id: currentItem.id, status, prevCursor: prev.cursor },
          ],
          touched: true,
        };
      });

      onSetStatus(currentItem.id, status);
    },
    [currentItem, onSetStatus]
  );

  const handleSkip = useCallback(() => {
    if (!currentItem) return;
    setExitDir("skip");
    setManualReveal(null);
    setSession((prev) => ({
      ...prev,
      cursor: Math.min(prev.ids.length, prev.cursor + 1),
      touched: true,
    }));
  }, [currentItem]);

  const handleUndoAction = useCallback(() => {
    if (undoStack.length === 0) return;
    const topUndo = undoStack[undoStack.length - 1];
    onUndo();

    setExitDir("none");
    setManualReveal(null);

    setSession((prev) => {
      if (prev.history.length === 0) return prev;
      const last = prev.history[prev.history.length - 1];
      if (!topUndo || last.id !== topUndo.id) {
        return prev;
      }
      const nextCounts = { ...prev.counts };
      if (
        last.status === "bilmiyorum" ||
        last.status === "emin-degilim" ||
        last.status === "biliyorum" ||
        last.status === "aktif"
      ) {
        nextCounts[last.status] = Math.max(0, nextCounts[last.status] - 1);
      }
      return {
        ...prev,
        cursor: last.prevCursor,
        counts: nextCounts,
        history: prev.history.slice(0, -1),
      };
    });
  }, [undoStack, onUndo]);

  const handleNextBatch = useCallback(() => {
    const excludeSet = new Set<string>([...session.seenIds, ...session.ids]);
    const next = buildTriageSession(
      bundle,
      progress,
      filter,
      settings.batchSize,
      filterKey,
      excludeSet
    );
    setExitDir("none");
    setManualReveal(null);
    setSession(next);
  }, [bundle, progress, filter, settings.batchSize, filterKey, session.seenIds, session.ids]);

  const handleSelectTrack = (track: StudyFilter["track"]) => {
    const patch: Partial<StudyFilter> = { track, section: "ALL" };
    if (
      filter.particle &&
      track !== "PV" &&
      track !== "ALL" &&
      track !== "PHRASES"
    ) {
      patch.particle = "";
    }
    if (
      filter.trapGroup &&
      track !== "ED" &&
      track !== "ALL" &&
      track !== "PHRASES"
    ) {
      patch.trapGroup = "";
    }
    onFilterChange(patch);
  };

  // Physical keyboard shortcuts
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

      if (event.code === "KeyS") {
        event.preventDefault();
        onUpdateSettings({ rate: settings.rate === 1 ? 0.75 : 1 });
        return;
      }

      if (!currentItem) return;

      switch (event.code) {
        case "Space":
          event.preventDefault();
          handleToggleReveal();
          break;
        case "Digit1":
          event.preventDefault();
          handleDecide("bilmiyorum", "left");
          break;
        case "Digit2":
          event.preventDefault();
          handleDecide("emin-degilim", "up");
          break;
        case "Digit3":
          event.preventDefault();
          handleDecide("biliyorum", "right");
          break;
        case "Digit4":
          event.preventDefault();
          handleDecide("aktif", "right");
          break;
        case "KeyA":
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
          break;
        case "ArrowRight":
          event.preventDefault();
          handleSkip();
          break;
        default:
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    currentItem,
    handleDecide,
    handleSkip,
    handleToggleReveal,
    handleUndoAction,
    onUpdateSettings,
    settings.accent,
    settings.rate,
  ]);

  const progressRatio =
    session.ids.length > 0
      ? Math.min(100, Math.round((session.cursor / session.ids.length) * 100))
      : 0;
  const shownIndex =
    session.ids.length > 0
      ? Math.min(session.cursor + 1, session.ids.length)
      : 0;
  const remainingInBatch = Math.max(0, session.ids.length - session.cursor);

  const customStatusLabel =
    filter.status === "KNOWN"
      ? "Bilinenler"
      : filter.status !== "none" &&
          filter.status !== "WEAK" &&
          filter.status !== "ALL"
        ? STATUS_META[filter.status].shortLabel
        : null;

  const hasNextCard = session.cursor + 1 < session.ids.length;

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Top compact scope bar */}
      <div className="shrink-0 border-b border-border/75 bg-card/70 px-3 py-2.5 backdrop-blur-xs sm:px-5">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-2">
          {/* Row 1: Track chips */}
          <div
            className="flex items-center gap-1 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            role="group"
            aria-label="Seviye ve kategori filtresi"
          >
            {TRACK_CHIPS.map((chip) => {
              const active = filter.track === chip.value;
              return (
                <button
                  key={chip.value}
                  type="button"
                  onClick={() => handleSelectTrack(chip.value)}
                  aria-pressed={active}
                  className={cn(
                    "shrink-0 rounded-lg border px-2.5 py-1 font-mono text-xs font-medium transition-colors touch-manipulation select-none",
                    active
                      ? "border-amber-600/80 bg-amber-500/15 text-amber-900 dark:border-amber-400/70 dark:bg-amber-500/20 dark:text-amber-200"
                      : "border-border/70 bg-background/70 text-muted-foreground hover:border-border hover:text-foreground"
                  )}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          {/* Row 2: Status quick toggle, section select, batch size, reveal toggle & active chips */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {/* Status quick toggle */}
              <div
                className="inline-flex items-center rounded-xl border border-border/80 bg-muted/65 p-0.5"
                role="group"
                aria-label="Durum filtresi"
              >
                {STATUS_QUICK_OPTIONS.map((opt) => {
                  const active = filter.status === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onFilterChange({ status: opt.value })}
                      aria-pressed={active}
                      className={cn(
                        "rounded-lg px-2.5 py-1 text-xs font-medium transition-colors touch-manipulation select-none",
                        active
                          ? "bg-card text-foreground shadow-2xs ring-1 ring-border/70"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {customStatusLabel ? (
                <button
                  type="button"
                  onClick={() => onFilterChange({ status: "none" })}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-xs font-medium text-amber-900 touch-manipulation dark:text-amber-200"
                >
                  <span>Durum: {customStatusLabel}</span>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}

              {/* Section / Letter select when single track is selected */}
              {activeSections.length > 0 ? (
                <select
                  aria-label="Bölüm veya harf seçimi"
                  value={filter.section || "ALL"}
                  onChange={(e) => onFilterChange({ section: e.target.value })}
                  className="h-8 max-w-[165px] rounded-xl border border-border/80 bg-background px-2.5 text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring sm:max-w-[210px]"
                >
                  <option value="ALL">
                    {filter.track === "PV" ||
                    filter.track === "GK" ||
                    filter.track === "ED"
                      ? "Tüm Bölümler"
                      : "Tüm Harfler"}
                  </option>
                  {activeSections.map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}
                    </option>
                  ))}
                </select>
              ) : null}

              {/* Active particle / trap / query chips */}
              {filter.particle ? (
                <button
                  type="button"
                  onClick={() => onFilterChange({ particle: "" })}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-400/50 bg-rose-500/10 px-2 py-1 font-mono text-xs font-medium text-rose-800 touch-manipulation hover:bg-rose-500/15 dark:text-rose-200"
                >
                  <span>Edat: {filter.particle}</span>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}

              {filter.trapGroup ? (
                <button
                  type="button"
                  onClick={() => onFilterChange({ trapGroup: "" })}
                  className="inline-flex items-center gap-1 rounded-lg border border-orange-400/50 bg-orange-500/10 px-2 py-1 text-xs font-medium text-orange-900 touch-manipulation hover:bg-orange-500/15 dark:text-orange-200"
                >
                  <span className="max-w-[160px] truncate">
                    Tuzak: {trapGuideTitle}
                  </span>
                  <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </button>
              ) : null}

              {filter.query.trim() ? (
                <button
                  type="button"
                  onClick={() => onFilterChange({ query: "" })}
                  className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted px-2 py-1 text-xs font-medium text-foreground touch-manipulation hover:bg-muted/80"
                >
                  <span className="max-w-[130px] truncate">
                    “{filter.query.trim()}”
                  </span>
                  <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            {/* Right controls: Batch size + Direkt Açık */}
            <div className="flex items-center gap-1.5">
              <div
                className="inline-flex items-center rounded-xl border border-border/80 bg-muted/65 p-0.5 font-mono text-xs"
                role="group"
                aria-label="Paket boyutu"
              >
                {BATCH_OPTIONS.map((opt) => {
                  const active = settings.batchSize === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onUpdateSettings({ batchSize: opt.value })}
                      aria-pressed={active}
                      className={cn(
                        "rounded-lg px-2 py-1 font-medium transition-colors touch-manipulation select-none",
                        active
                          ? "bg-card text-foreground shadow-2xs ring-1 ring-border/70"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    revealImmediate: !settings.revealImmediate,
                  })
                }
                aria-pressed={settings.revealImmediate}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium transition-colors touch-manipulation select-none",
                  settings.revealImmediate
                    ? "border-amber-600/70 bg-amber-500/15 text-amber-900 dark:border-amber-400/60 dark:text-amber-200"
                    : "border-border/80 bg-background text-muted-foreground hover:text-foreground"
                )}
                title="Kart açıldığında Türkçe anlamı otomatik göster"
              >
                {settings.revealImmediate ? (
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Direkt Açık</span>
              </button>
            </div>
          </div>

          {/* Row 3: Thin crisp progress line + mono counter */}
          <div className="flex items-center gap-3">
            <div
              className="h-1 flex-1 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuenow={progressRatio}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Paket ilerlemesi"
            >
              <div
                className="h-full rounded-full bg-amber-600 transition-[width] duration-200 dark:bg-amber-500"
                style={{ width: `${progressRatio}%` }}
              />
            </div>
            <div className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
              {session.ids.length > 0 ? (
                isBatchComplete ? (
                  <span>
                    {session.ids.length} / {session.ids.length} · Tamamlandı
                  </span>
                ) : (
                  <span>
                    {shownIndex} / {session.ids.length}
                    {session.totalPoolAtStart > session.ids.length
                      ? ` · Havuz ${session.totalPoolAtStart}`
                      : ` · Kalan ${remainingInBatch}`}
                  </span>
                )
              ) : (
                <span>0 / 0</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Center card arena */}
      <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden px-3 py-2 sm:px-6 sm:py-4">
        {currentItem ? (
          <div className="relative flex h-full w-full max-w-xl items-center justify-center">
            {/* Subtle physical deck silhouette behind active card */}
            {hasNextCard ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 bottom-1 top-3 rounded-3xl border border-border/50 bg-card/55 opacity-70"
              />
            ) : null}

            <AnimatePresence mode="popLayout" custom={exitDir} initial={false}>
              <SwipeableTriageCard
                key={cardKey}
                item={currentItem}
                currentStatus={currentStatus}
                isRevealed={isRevealed}
                accent={settings.accent}
                rate={settings.rate}
                onToggleReveal={handleToggleReveal}
                onCommitSwipe={(status, dir) => handleDecide(status, dir)}
              />
            </AnimatePresence>
          </div>
        ) : isBatchComplete ? (
          /* Batch Complete Editorial Summary */
          <div className="w-full max-w-lg rounded-3xl border border-border/85 bg-card p-6 text-card-foreground shadow-sm sm:p-8 dark:shadow-[0_24px_60px_-28px_rgba(0,0,0,0.9)]">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  Paket Tamamlandı
                </p>
                <h2 className="mt-1 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  {session.ids.length} kart değerlendirildi
                </h2>
              </div>
              {undoStack.length > 0 ? (
                <button
                  type="button"
                  onClick={handleUndoAction}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-muted/60 px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted touch-manipulation"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Geri Al
                </button>
              ) : null}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-2xl border border-emerald-300/70 bg-emerald-50/70 p-3 dark:border-emerald-500/25 dark:bg-emerald-950/35">
                <div className="font-mono text-2xl font-bold text-emerald-800 tabular-nums dark:text-emerald-200">
                  {session.counts.biliyorum}
                </div>
                <div className="mt-0.5 text-xs font-medium text-emerald-800/90 dark:text-emerald-300">
                  Biliyorum
                </div>
              </div>
              <div className="rounded-2xl border border-sky-300/70 bg-sky-50/70 p-3 dark:border-sky-500/25 dark:bg-sky-950/35">
                <div className="font-mono text-2xl font-bold text-sky-800 tabular-nums dark:text-sky-200">
                  {session.counts.aktif}
                </div>
                <div className="mt-0.5 text-xs font-medium text-sky-800/90 dark:text-sky-300">
                  Aktif
                </div>
              </div>
              <div className="rounded-2xl border border-amber-300/70 bg-amber-50/75 p-3 dark:border-amber-500/25 dark:bg-amber-950/35">
                <div className="font-mono text-2xl font-bold text-amber-900 tabular-nums dark:text-amber-200">
                  {session.counts["emin-degilim"]}
                </div>
                <div className="mt-0.5 text-xs font-medium text-amber-900/90 dark:text-amber-300">
                  Emin Değilim
                </div>
              </div>
              <div className="rounded-2xl border border-rose-300/70 bg-rose-50/70 p-3 dark:border-rose-500/25 dark:bg-rose-950/35">
                <div className="font-mono text-2xl font-bold text-rose-800 tabular-nums dark:text-rose-200">
                  {session.counts.bilmiyorum}
                </div>
                <div className="mt-0.5 text-xs font-medium text-rose-800/90 dark:text-rose-300">
                  Bilmiyorum
                </div>
              </div>
            </div>

            <p className="mt-4 text-xs text-muted-foreground sm:text-sm">
              {nextPoolCount > 0
                ? `Bu filtrede ${nextPoolCount} kart daha bekliyor. Zayıf işaretlediklerin otomatik olarak Akıllı Tekrar kuyruğuna eklendi.`
                : "Bu filtredeki tüm kartları bitirdin. Zayıf havuzunu pekiştirebilir veya yeni bir seviye seçebilirsin."}
            </p>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              {nextPoolCount > 0 ? (
                <button
                  type="button"
                  onClick={handleNextBatch}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-amber-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-amber-700 active:scale-[0.99] touch-manipulation dark:bg-amber-500 dark:text-neutral-950 dark:hover:bg-amber-400"
                >
                  <span>Sonraki Pakete Geç</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onResetFilter}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-amber-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-amber-700 active:scale-[0.99] touch-manipulation dark:bg-amber-500 dark:text-neutral-950 dark:hover:bg-amber-400"
                >
                  <span>Filtreyi Sıfırla</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onSwitchMode("review")}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl border border-border bg-muted/70 px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted active:scale-[0.99] touch-manipulation"
              >
                <span>Zayıfları Tekrar Et</span>
              </button>
            </div>
          </div>
        ) : isEmptyPool ? (
          /* Empty Filter State */
          <div className="w-full max-w-md rounded-3xl border border-border/85 bg-card p-6 text-center text-card-foreground shadow-sm sm:p-8">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Eşleşen Kart Yok
            </p>
            <h2 className="mt-1.5 text-lg font-bold tracking-tight text-foreground sm:text-xl">
              Bu kapsamda bekleyen kayıt bulunmuyor
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {filter.status === "none"
                ? "Seçili seviyedeki tüm kartları zaten işaretlemiş olabilirsin."
                : "Seçili filtre kombinasyonu için gösterilecek kart yok."}
            </p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              {filter.status !== "ALL" ? (
                <button
                  type="button"
                  onClick={() => onFilterChange({ status: "ALL" })}
                  className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-2xl bg-amber-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-amber-700 touch-manipulation dark:bg-amber-500 dark:text-neutral-950"
                >
                  Tümünü Göster
                </button>
              ) : null}
              <button
                type="button"
                onClick={onResetFilter}
                className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-2xl border border-border bg-muted/70 px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted touch-manipulation"
              >
                Filtreyi Sıfırla
              </button>
              <button
                type="button"
                onClick={() => onSwitchMode("review")}
                className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-2xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted/60 touch-manipulation"
              >
                Zayıfları Tekrar Et
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* Bottom thumb-zone control dock */}
      <div className="mx-auto w-full max-w-xl shrink-0 px-3 pt-1.5 pb-3 sm:px-6 sm:pb-5">
        {/* Compact utility bar */}
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleUndoAction}
              disabled={undoStack.length === 0}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border/80 bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted/70 disabled:cursor-not-allowed disabled:opacity-45 touch-manipulation select-none"
              title="Son işlemi geri al (Z)"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Geri Al</span>
              <kbd className="hidden rounded border border-border/80 bg-muted px-1 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block">
                Z
              </kbd>
            </button>

            <button
              type="button"
              onClick={handleSkip}
              disabled={!currentItem}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border/80 bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted/70 disabled:cursor-not-allowed disabled:opacity-45 touch-manipulation select-none"
              title="Sonraki karta geç (→)"
            >
              <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Atla</span>
              <kbd className="hidden rounded border border-border/80 bg-muted px-1 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block">
                →
              </kbd>
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ autoSpeak: !settings.autoSpeak })
            }
            aria-pressed={settings.autoSpeak}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors touch-manipulation select-none",
              settings.autoSpeak
                ? "border-amber-600/70 bg-amber-500/15 text-amber-900 dark:border-amber-400/60 dark:text-amber-200"
                : "border-border/80 bg-card text-muted-foreground hover:text-foreground"
            )}
            title="Her yeni kartta otomatik telaffuz"
          >
            {settings.autoSpeak ? (
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Otomatik Ses</span>
          </button>
        </div>

        {/* 4 explicit thumb-zone action buttons */}
        <div
          className="grid grid-cols-4 gap-2"
          role="group"
          aria-label="Bilgi düzeyi değerlendirme butonları"
        >
          {(
            [
              {
                status: "bilmiyorum" as const,
                label: "Bilmiyorum",
                keycap: "1",
                dir: "left" as const,
                Icon: X,
              },
              {
                status: "emin-degilim" as const,
                label: "Emin Değilim",
                keycap: "2",
                dir: "up" as const,
                Icon: HelpCircle,
              },
              {
                status: "biliyorum" as const,
                label: "Biliyorum",
                keycap: "3",
                dir: "right" as const,
                Icon: Check,
              },
              {
                status: "aktif" as const,
                label: "Aktif",
                keycap: "4",
                dir: "right" as const,
                Icon: CheckCheck,
              },
            ] as const
          ).map(({ status, label, keycap, dir, Icon }) => {
            const meta = STATUS_META[status];
            const isActiveCurrent = currentItem && currentStatus === status;
            return (
              <button
                key={status}
                type="button"
                disabled={!currentItem}
                onClick={() => {
                  vibrateShort();
                  handleDecide(status, dir);
                }}
                className={cn(
                  "relative flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-2xl border px-1.5 py-2 text-center transition-all touch-manipulation select-none disabled:cursor-not-allowed disabled:opacity-45",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  isActiveCurrent ? meta.activeButtonClass : meta.buttonClass
                )}
              >
                <span className="hidden font-mono text-[10px] leading-none opacity-65 sm:absolute sm:top-1.5 sm:right-2 sm:inline-block">
                  {keycap}
                </span>
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="line-clamp-1 text-[11px] font-semibold leading-tight sm:text-xs">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
