"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
  AlertTriangle,
  BookOpenText,
  CheckCheck,
  Layers,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  filterLexicon,
  TRACK_META,
} from "@/lib/ingilizce/lexicon-loader";
import { isDueForReview, isLeech } from "@/lib/ingilizce/srs";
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
} from "@/lib/ingilizce/types";
import { SpeakButton } from "./audio-controls";
import {
  cycleMasteryStatus,
  formatItemCode,
  splitHighlightedExample,
  STATUS_META,
  TRACK_PILL_CLASSES,
} from "./status-tokens";

export interface LibraryViewProps {
  bundle: LexiconBundle;
  progress: Record<string, ProgressRecord>;
  settings: EnglishSettings;
  filter: StudyFilter;
  onFilterChange: (patch: Partial<StudyFilter>) => void;
  onResetFilter: () => void;
  onSetStatus: (id: string, status: MasteryStatus) => void;
  onBulkSetStatus: (ids: string[], status: MasteryStatus) => void;
  onSwitchMode: (mode: StudyMode) => void;
}

const STATUS_CHIPS: ReadonlyArray<{
  value: StudyFilter["status"];
  label: string;
}> = [
  { value: "ALL", label: "Tümü" },
  { value: "none", label: "Bakılmadı" },
  { value: "bilmiyorum", label: "Bilmiyorum" },
  { value: "emin-degilim", label: "Emin Değilim" },
  { value: "biliyorum", label: "Biliyorum" },
  { value: "aktif", label: "Aktif" },
];

const INSPECTOR_STATUS_ACTIONS: readonly MasteryStatus[] = [
  "bilmiyorum",
  "emin-degilim",
  "biliyorum",
  "aktif",
];

function isSingleTrack(
  track: StudyFilter["track"]
): track is LexiconTrack {
  return track !== "ALL" && track !== "CEFR" && track !== "PHRASES";
}

function formatNextDueLabel(
  rec: ProgressRecord | undefined,
  nowTs: number
): string {
  if (!rec?.srs) return "Planlanmadı";
  const evalNow = Math.max(nowTs, rec.updatedAt);
  if (isDueForReview(rec, evalNow)) return "Vadesi geldi";
  try {
    return new Intl.DateTimeFormat("tr-TR", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(rec.srs.due));
  } catch {
    return new Date(rec.srs.due).toLocaleDateString("tr-TR");
  }
}

interface ItemDetailPanelProps {
  item: LexiconItem;
  record: ProgressRecord | undefined;
  settings: EnglishSettings;
  nowTs: number;
  onSetStatus: (id: string, status: MasteryStatus) => void;
  onCloseMobile?: () => void;
}

function ItemDetailPanel({
  item,
  record,
  settings,
  nowTs,
  onSetStatus,
  onCloseMobile,
}: ItemDetailPanelProps) {
  const status: MasteryStatus = record?.status ?? "none";
  const statusMeta = STATUS_META[status];
  const highlighted = item.ex
    ? splitHighlightedExample(item.ex, item.w)
    : null;
  const leech = isLeech(record);

  return (
    <div className="flex h-full flex-col">
      {/* Header strip */}
      <div className="flex items-start justify-between gap-3 border-b border-border/80 px-5 py-4">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                "inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold",
                TRACK_PILL_CLASSES[item.t]
              )}
            >
              {formatItemCode(item)}
            </span>
            {item.p ? (
              <span className="rounded-md border border-border bg-muted/70 px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                {item.p}
              </span>
            ) : null}
            {item.pt ? (
              <span className="rounded-md border border-amber-500/40 bg-amber-500/12 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-800 dark:text-amber-300">
                {item.pt.toUpperCase()}
              </span>
            ) : null}
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold",
                statusMeta.badgeClass
              )}
            >
              <span
                className={cn("h-1.5 w-1.5 rounded-full", statusMeta.dotClass)}
              />
              {statusMeta.label}
            </span>
          </div>

          <p className="truncate font-mono text-[11px] text-muted-foreground">
            {TRACK_META[item.t].label} · {item.s}
          </p>
        </div>

        {onCloseMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Detay panelini kapat"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground transition-colors hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-5 overflow-y-auto overscroll-y-contain px-5 py-4">
        {/* Headword + Speak */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <h2 className="break-words text-2xl font-bold tracking-tight text-foreground">
              {item.w}
            </h2>
            <p className="text-sm leading-relaxed text-foreground/90 sm:text-[15px]">
              {item.tr}
            </p>
          </div>
          <SpeakButton
            text={item.w}
            accent={settings.accent}
            rate={settings.rate}
            size="md"
            stopPropagation={false}
          />
        </div>

        {/* Example Sentence */}
        {item.ex ? (
          <div className="space-y-2.5 rounded-xl border border-border/90 bg-background/80 p-3.5">
            <div className="flex items-start justify-between gap-2.5">
              <p className="text-sm leading-relaxed text-foreground">
                {highlighted ? (
                  <>
                    {highlighted.before}
                    <mark className="rounded bg-amber-500/20 px-1 py-0.5 font-semibold text-amber-950 dark:bg-amber-500/25 dark:text-amber-200">
                      {highlighted.match}
                    </mark>
                    {highlighted.after}
                  </>
                ) : (
                  item.ex
                )}
              </p>
              <SpeakButton
                text={item.ex}
                accent={settings.accent}
                rate={settings.rate}
                size="sm"
                stopPropagation={false}
                ariaLabel="Örnek cümleyi dinle"
              />
            </div>
            {item.ext ? (
              <p className="border-t border-border/60 pt-2 text-xs leading-relaxed text-muted-foreground">
                {item.ext}
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Tactic / Trap Note */}
        {item.tip ? (
          <div className="rounded-r-xl border border-l-[3px] border-amber-500/35 border-l-amber-500 bg-amber-500/8 px-3.5 py-3">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-amber-800 dark:text-amber-300">
              Taktik &amp; Tuzak Notu
            </p>
            <p className="mt-1 text-xs leading-relaxed text-foreground/90">
              {item.tip}
            </p>
          </div>
        ) : null}

        {/* SRS Metadata */}
        <div className="rounded-xl border border-border/80 bg-background/60 p-3.5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              SRS Tekrar Durumu
            </span>
            {leech ? (
              <span className="inline-flex items-center gap-1 rounded border border-rose-500/35 bg-rose-500/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-700 dark:text-rose-300">
                <AlertTriangle className="h-3 w-3" />
                Takılan Kart
              </span>
            ) : null}
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-border/60 bg-card px-2.5 py-2">
              <p className="text-[10px] text-muted-foreground">Tekrar</p>
              <p className="mt-0.5 font-mono text-sm font-bold text-foreground">
                {record?.srs?.reps ?? 0}
              </p>
            </div>
            <div className="rounded-lg border border-border/60 bg-card px-2.5 py-2">
              <p className="text-[10px] text-muted-foreground">Hata</p>
              <p className="mt-0.5 font-mono text-sm font-bold text-foreground">
                {record?.srs?.lapses ?? 0}
              </p>
            </div>
            <div className="rounded-lg border border-border/60 bg-card px-2.5 py-2">
              <p className="text-[10px] text-muted-foreground">Sonraki</p>
              <p className="mt-0.5 truncate font-mono text-[11px] font-semibold text-foreground">
                {formatNextDueLabel(record, nowTs)}
              </p>
            </div>
          </div>
        </div>

        {/* Mastery Controls */}
        <div className="space-y-2.5">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
            Hakimiyet Durumunu Güncelle
          </p>
          <div className="grid grid-cols-2 gap-2">
            {INSPECTOR_STATUS_ACTIONS.map((targetStatus) => {
              const meta = STATUS_META[targetStatus];
              const isActive = status === targetStatus;
              return (
                <button
                  key={targetStatus}
                  type="button"
                  onClick={() => onSetStatus(item.id, targetStatus)}
                  aria-pressed={isActive}
                  className={cn(
                    "flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all touch-manipulation select-none",
                    isActive ? meta.activeButtonClass : meta.buttonClass
                  )}
                >
                  <span
                    className={cn(
                      "h-2 w-2 shrink-0 rounded-full",
                      isActive ? "bg-current" : meta.dotClass
                    )}
                  />
                  <span>{meta.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={status === "none"}
            onClick={() => onSetStatus(item.id, "none")}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-45"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Sıfırla (Bakılmadı)</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function LibraryView({
  bundle,
  progress,
  settings,
  filter,
  onFilterChange,
  onResetFilter,
  onSetStatus,
  onBulkSetStatus,
  onSwitchMode,
}: LibraryViewProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const scrollParentRef = useRef<HTMLDivElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [confirmBulkKey, setConfirmBulkKey] = useState<string | null>(null);
  const [nowTs] = useState<number>(() => Date.now());

  const deferredQuery = useDeferredValue(filter.query);
  const isSearchStale = deferredQuery !== filter.query;

  const effectiveFilter = useMemo<StudyFilter>(
    () => ({
      ...filter,
      query: deferredQuery,
    }),
    [filter, deferredQuery]
  );

  const filteredItems = useMemo(
    () => filterLexicon(bundle, progress, effectiveFilter),
    [bundle, progress, effectiveFilter]
  );

  const itemById = useMemo(() => {
    const map = new Map<string, LexiconItem>();
    for (let i = 0; i < bundle.items.length; i += 1) {
      map.set(bundle.items[i].id, bundle.items[i]);
    }
    return map;
  }, [bundle.items]);

  const activeSections = useMemo(() => {
    if (!isSingleTrack(filter.track)) return [];
    return bundle.sections[filter.track] ?? [];
  }, [bundle.sections, filter.track]);

  const filterSignature = `${filter.track}|${filter.status}|${filter.section}|${filter.particle}|${filter.trapGroup}|${deferredQuery}|${filteredItems.length}`;
  const isConfirmingBulk = confirmBulkKey === filterSignature;

  const hasAnyFilter =
    filter.track !== "ALL" ||
    filter.status !== "ALL" ||
    Boolean(filter.section) ||
    Boolean(filter.particle) ||
    Boolean(filter.trapGroup) ||
    Boolean(filter.query.trim());

  const desktopSelectedItem = useMemo(() => {
    if (filteredItems.length === 0) return null;
    if (selectedId) {
      const hit = filteredItems.find((it) => it.id === selectedId);
      if (hit) return hit;
    }
    return filteredItems[0];
  }, [filteredItems, selectedId]);

  const mobileSelectedItem = useMemo(() => {
    if (!selectedId) return null;
    return itemById.get(selectedId) ?? null;
  }, [itemById, selectedId]);

  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: filteredItems.length,
    getScrollElement: () => scrollParentRef.current,
    estimateSize: () => 76,
    overscan: 10,
  });

  // Focus search input when "/" is pressed outside form inputs; close mobile sheet on Escape
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && mobileSheetOpen) {
        setMobileSheetOpen(false);
        return;
      }

      if (
        event.key !== "/" ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target?.isContentEditable
      ) {
        return;
      }

      event.preventDefault();
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileSheetOpen]);

  const handleBulkConfirm = () => {
    const ids = filteredItems.map((it) => it.id);
    if (ids.length === 0) return;
    onBulkSetStatus(ids, "biliyorum");
    setConfirmBulkKey(null);
    toast.success(
      `${ids.length.toLocaleString("tr-TR")} kayıt "Biliyorum" olarak işaretlendi.`
    );
  };

  const canBulkMarkKnown =
    filteredItems.length >= 1 && filteredItems.length <= 500;

  return (
    <div className="flex h-full min-h-0 w-full overflow-hidden bg-background">
      {/* Left/Main Column: Sticky Filters + Virtualized List */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {/* Sticky Top Filter Zone */}
        <div className="shrink-0 space-y-2.5 border-b border-border/80 bg-background/95 px-3 py-3 backdrop-blur sm:px-4">
          {/* Row 1: Search Input + Section Select */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                data-testid="library-search-input"
                value={filter.query}
                onChange={(e) => onFilterChange({ query: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    if (filter.query) {
                      onFilterChange({ query: "" });
                    } else {
                      e.currentTarget.blur();
                    }
                  }
                }}
                placeholder="Kod (PV-012, A1 0047), kelime, Türkçe anlam veya taktik ara... (/)"
                aria-label="Sözlükte ara"
                className="h-11 w-full rounded-xl border border-border bg-card pl-9 pr-10 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/75 focus:border-amber-500"
              />
              {filter.query ? (
                <button
                  type="button"
                  onClick={() => {
                    onFilterChange({ query: "" });
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Aramayı temizle"
                  className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : (
                <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-muted/70 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground sm:inline-block">
                  /
                </kbd>
              )}
            </div>

            {activeSections.length > 0 ? (
              <select
                aria-label="Harf veya bölüm filtresi"
                value={filter.section}
                onChange={(e) => onFilterChange({ section: e.target.value })}
                className="h-11 max-w-[210px] shrink-0 rounded-xl border border-border bg-card px-3 text-xs font-medium text-foreground outline-none transition-colors focus:border-amber-500"
              >
                <option value="">
                  Tüm Bölümler ({activeSections.length})
                </option>
                {activeSections.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
            ) : null}
          </div>

          {/* Row 2: Horizontal Scrollable Track Chips */}
          <div
            className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5"
            role="group"
            aria-label="İzlek filtresi"
          >
            <button
              type="button"
              onClick={() =>
                onFilterChange({
                  track: "ALL",
                  section: "",
                  particle: "",
                  trapGroup: "",
                })
              }
              className={cn(
                "inline-flex min-h-[36px] shrink-0 items-center rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors touch-manipulation select-none",
                filter.track === "ALL"
                  ? "border-amber-500/60 bg-amber-500/15 text-amber-800 dark:text-amber-300"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              )}
            >
              Tümü
            </button>

            {LEXICON_TRACKS.map((track) => {
              const active = filter.track === track;
              return (
                <button
                  key={track}
                  type="button"
                  onClick={() =>
                    onFilterChange({
                      track,
                      section: "",
                      particle: "",
                      trapGroup: "",
                    })
                  }
                  className={cn(
                    "inline-flex min-h-[36px] shrink-0 items-center rounded-lg border px-2.5 py-1 font-mono text-xs font-bold transition-colors touch-manipulation select-none",
                    active
                      ? TRACK_PILL_CLASSES[track]
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  )}
                >
                  {track}
                </button>
              );
            })}

            {filter.particle ? (
              <button
                type="button"
                onClick={() => onFilterChange({ particle: "" })}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-amber-500/50 bg-amber-500/15 px-2.5 py-1 font-mono text-xs font-bold text-amber-800 dark:text-amber-300"
              >
                <span>Edat: {filter.particle.toUpperCase()}</span>
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}

            {filter.trapGroup ? (
              <button
                type="button"
                onClick={() => onFilterChange({ trapGroup: "" })}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-amber-500/50 bg-amber-500/15 px-2.5 py-1 font-mono text-xs font-bold text-amber-800 dark:text-amber-300"
              >
                <span>Tuzak: {filter.trapGroup}</span>
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          {/* Row 3: Status Chips */}
          <div
            className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5"
            role="group"
            aria-label="Durum filtresi"
          >
            {STATUS_CHIPS.map((chip) => {
              const active = filter.status === chip.value;
              const statusDot =
                chip.value !== "ALL" &&
                chip.value !== "WEAK" &&
                chip.value !== "KNOWN"
                  ? STATUS_META[chip.value].dotClass
                  : null;

              return (
                <button
                  key={chip.value}
                  type="button"
                  onClick={() => onFilterChange({ status: chip.value })}
                  className={cn(
                    "inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors touch-manipulation select-none",
                    active
                      ? "border-amber-500/60 bg-amber-500/15 font-semibold text-amber-800 dark:text-amber-300"
                      : "border-border/80 bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  {statusDot ? (
                    <span className={cn("h-1.5 w-1.5 rounded-full", statusDot)} />
                  ) : null}
                  <span>{chip.label}</span>
                </button>
              );
            })}
          </div>

          {/* Row 4: Counter + Bulk Action + Triage Switch */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">
                {filteredItems.length.toLocaleString("tr-TR")}
              </span>
              <span>/ {bundle.total.toLocaleString("tr-TR")} kayıt</span>
              {isSearchStale ? (
                <span className="text-[11px] text-amber-600 dark:text-amber-400">
                  filtreleniyor…
                </span>
              ) : null}
              {hasAnyFilter ? (
                <button
                  type="button"
                  onClick={onResetFilter}
                  className="ml-1 font-sans text-xs font-medium text-amber-700 underline-offset-2 hover:underline dark:text-amber-400"
                >
                  Sıfırla
                </button>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {canBulkMarkKnown ? (
                !isConfirmingBulk ? (
                  <button
                    type="button"
                    data-testid="library-bulk-known-btn"
                    onClick={() => setConfirmBulkKey(filterSignature)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-500/18 dark:text-emerald-300"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    <span>
                      Görünenleri Biliyorum İşaretle (
                      {filteredItems.length.toLocaleString("tr-TR")})
                    </span>
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/50 bg-emerald-500/10 px-2.5 py-1 text-xs">
                    <span className="font-semibold text-emerald-900 dark:text-emerald-200">
                      Emin misin?
                    </span>
                    <button
                      type="button"
                      data-testid="library-bulk-known-confirm"
                      onClick={handleBulkConfirm}
                      className="rounded-md bg-emerald-600 px-2.5 py-1 font-bold text-white hover:bg-emerald-700"
                    >
                      Onayla
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmBulkKey(null)}
                      className="rounded-md border border-border bg-card px-2 py-1 font-medium text-foreground hover:bg-muted"
                    >
                      İptal
                    </button>
                  </div>
                )
              ) : null}

              <button
                type="button"
                disabled={filteredItems.length === 0}
                onClick={() => onSwitchMode("triage")}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-amber-500/45 bg-amber-500/12 px-3 py-1.5 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-500/20 disabled:cursor-not-allowed disabled:opacity-45 dark:text-amber-300"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Bu filtreyi kartla tara</span>
              </button>
            </div>
          </div>
        </div>

        {/* Virtualized List Area */}
        <div
          ref={scrollParentRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain"
        >
          {filteredItems.length === 0 ? (
            <div className="flex h-full min-h-[260px] flex-col items-center justify-center gap-3 px-6 py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-card text-muted-foreground">
                <BookOpenText className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  Bu filtreye uyan kayıt bulunamadı
                </p>
                <p className="max-w-sm text-xs text-muted-foreground">
                  Arama ifadesini kısaltabilir veya aktif izlek / durum
                  filtrelerini temizleyebilirsiniz.
                </p>
              </div>
              {hasAnyFilter ? (
                <button
                  type="button"
                  onClick={onResetFilter}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-amber-500/50 bg-amber-500/12 px-4 py-2 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-500/20 dark:text-amber-300"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Tüm Filtreleri Sıfırla</span>
                </button>
              ) : null}
            </div>
          ) : (
            <div
              style={{
                height: `${virtualizer.getTotalSize()}px`,
                width: "100%",
                position: "relative",
              }}
            >
              {virtualizer.getVirtualItems().map((virtualRow) => {
                const item = filteredItems[virtualRow.index];
                if (!item) return null;
                const rec = progress[item.id];
                const status: MasteryStatus = rec?.status ?? "none";
                const meta = STATUS_META[status];
                const isSelected = desktopSelectedItem?.id === item.id;
                const hasRichContext = Boolean(item.ex || item.tip);

                return (
                  <div
                    key={item.id}
                    data-testid="lexicon-row"
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setSelectedId(item.id);
                      setMobileSheetOpen(true);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedId(item.id);
                        setMobileSheetOpen(true);
                      }
                    }}
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      height: `${virtualRow.size}px`,
                      transform: `translateY(${virtualRow.start}px)`,
                    }}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-2.5 border-b border-border/70 px-3 transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-ring sm:px-4",
                      isSelected
                        ? "bg-amber-500/8 lg:border-l-[3px] lg:border-l-amber-500"
                        : "hover:bg-muted/45"
                    )}
                  >
                    {/* Left: 2-line max Headword + Code + Meaning */}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="truncate text-sm font-semibold text-foreground sm:text-[15px]">
                          {item.w}
                        </span>
                        <span
                          className={cn(
                            "shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none",
                            TRACK_PILL_CLASSES[item.t]
                          )}
                        >
                          {formatItemCode(item)}
                        </span>
                        {item.p ? (
                          <span className="hidden shrink-0 font-mono text-[10px] text-muted-foreground sm:inline">
                            {item.p}
                          </span>
                        ) : null}
                        {hasRichContext ? (
                          <span
                            title="Örnek cümle veya taktik notu var"
                            aria-label="Örnek cümle veya taktik notu var"
                            className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500"
                          />
                        ) : null}
                      </div>

                      <p className="truncate text-xs text-muted-foreground">
                        {item.tr}
                      </p>
                    </div>

                    {/* Right: Compact Speak + 1-Tap Status Pill */}
                    <div className="flex shrink-0 items-center gap-1.5">
                      <SpeakButton
                        text={item.w}
                        accent={settings.accent}
                        rate={settings.rate}
                        size="sm"
                        stopPropagation
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSetStatus(item.id, cycleMasteryStatus(status));
                        }}
                        onPointerDown={(e) => e.stopPropagation()}
                        title={`Durumu değiştir (Şu an: ${meta.label})`}
                        aria-label={`${item.w} durumu: ${meta.label}. Değiştirmek için dokunun`}
                        className={cn(
                          "inline-flex min-h-[38px] min-w-[88px] items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-semibold transition-colors touch-manipulation select-none sm:min-w-[104px]",
                          meta.badgeClass
                        )}
                      >
                        <span
                          className={cn(
                            "h-1.5 w-1.5 shrink-0 rounded-full",
                            meta.dotClass
                          )}
                        />
                        <span className="truncate">
                          {status === "none" ? "Bakılmadı" : meta.shortLabel}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Desktop Always-Visible Detail Inspector */}
      <aside className="hidden w-[380px] shrink-0 flex-col border-l border-border bg-card/50 lg:flex xl:w-[420px]">
        {desktopSelectedItem ? (
          <ItemDetailPanel
            item={desktopSelectedItem}
            record={progress[desktopSelectedItem.id]}
            settings={settings}
            nowTs={nowTs}
            onSetStatus={onSetStatus}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2.5 p-8 text-center">
            <Sparkles className="h-5 w-5 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">
              İncelemek için bir kayıt seçin
            </p>
            <p className="text-xs text-muted-foreground">
              Listedeki herhangi bir satıra tıklayarak telaffuz, örnek cümle ve
              SRS geçmişini görüntüleyebilirsiniz.
            </p>
          </div>
        )}
      </aside>

      {/* Mobile Slide-Up Bottom Sheet Inspector */}
      {mobileSheetOpen && mobileSelectedItem ? (
        <div
          className="fixed inset-0 z-[150] flex items-end bg-zinc-950/60 backdrop-blur-[2px] lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={`${mobileSelectedItem.w} detayları`}
          onClick={() => setMobileSheetOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-summary-sheet flex max-h-[86dvh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-border bg-card pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl"
          >
            <div className="flex justify-center pt-2.5">
              <span className="h-1 w-10 rounded-full bg-border" />
            </div>
            <div className="min-h-0 flex-1 overflow-hidden">
              <ItemDetailPanel
                item={mobileSelectedItem}
                record={progress[mobileSelectedItem.id]}
                settings={settings}
                nowTs={nowTs}
                onSetStatus={onSetStatus}
                onCloseMobile={() => setMobileSheetOpen(false)}
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
