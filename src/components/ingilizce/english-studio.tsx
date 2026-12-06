"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Compass,
  Flame,
  Keyboard,
  Layers,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  loadLexiconBundle,
  resetLexiconBundleCache,
  TRACK_META,
} from "@/lib/ingilizce/lexicon-loader";
import { isDueForReview } from "@/lib/ingilizce/srs";
import { useEnglishStore } from "@/lib/ingilizce/storage";
import {
  LEXICON_TRACKS,
  type LexiconBundle,
  type LexiconTrack,
  type StudyFilter,
  type StudyMode,
} from "@/lib/ingilizce/types";
import { AudioSettingsPill } from "./audio-controls";
import { GuidesSyncView } from "./guides-sync-view";
import { LibraryView } from "./library-view";
import { ReviewView } from "./review-view";
import { TRACK_PILL_CLASSES } from "./status-tokens";
import { TriageView } from "./triage-view";

const DEFAULT_TRIAGE_FILTER: StudyFilter = {
  track: "ALL",
  status: "none",
  section: "",
  particle: "",
  trapGroup: "",
  query: "",
};

const DEFAULT_LIBRARY_FILTER: StudyFilter = {
  track: "ALL",
  status: "ALL",
  section: "",
  particle: "",
  trapGroup: "",
  query: "",
};

const MODE_LABELS: Record<StudyMode, string> = {
  triage: "Kartla Tara",
  review: "Akıllı Tekrar",
  library: "Sözlük",
  guides: "Rehber & Senkron",
};

const SHORTCUT_GROUPS: ReadonlyArray<{
  title: string;
  items: ReadonlyArray<{ keys: string[]; label: string }>;
}> = [
  {
    title: "Kartla Tara & Akıllı Tekrar",
    items: [
      { keys: ["Space"], label: "Anlamı ve örnek cümleyi göster / gizle" },
      { keys: ["1"], label: "Bilmiyorum (Tara) · Tekrar (SRS)" },
      { keys: ["2"], label: "Emin Değilim (Tara) · Zor (SRS)" },
      { keys: ["3"], label: "Biliyorum (Tara) · İyi (SRS)" },
      { keys: ["4"], label: "Aktif (Tara) · Kolay (SRS)" },
      { keys: ["A"], label: "Kelimeyi veya kalıbı sesli dinle" },
      { keys: ["Shift", "A"], label: "Örnek cümleyi sesli dinle" },
      { keys: ["S"], label: "Konuşma hızını değiştir (0.75× / 1×)" },
      { keys: ["→"], label: "Mevcut kartı atla (Tara)" },
      { keys: ["Z"], label: "Son kararı geri al (Ctrl+Z)" },
    ],
  },
  {
    title: "Sözlük & Genel",
    items: [
      { keys: ["/"], label: "Sözlük arama kutusuna odaklan" },
      { keys: ["?"], label: "Klavye kısayolları penceresini aç / kapat" },
      { keys: ["Esc"], label: "Açık pencereyi veya aramayı kapat" },
    ],
  },
];

function isEditableEventTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return target.isContentEditable;
}

export function EnglishStudio() {
  const store = useEnglishStore();
  const [bundle, setBundle] = useState<LexiconBundle | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [mode, setMode] = useState<StudyMode>("triage");
  const [filter, setFilter] = useState<StudyFilter>(DEFAULT_TRIAGE_FILTER);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [clockTs, setClockTs] = useState<number>(() => Date.now());

  // Load lexicon bundle once (and on explicit retry)
  useEffect(() => {
    let cancelled = false;
    loadLexiconBundle()
      .then((data) => {
        if (cancelled) return;
        setBundle(data);
        setLoadError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : "İngilizce sözlük verisi yüklenemedi."
        );
      });

    return () => {
      cancelled = true;
    };
  }, [reloadNonce]);

  // Keep due count clock fresh every 60s
  useEffect(() => {
    const id = window.setInterval(() => {
      setClockTs(Date.now());
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);

  // Global "?" keyboard shortcut for shortcut cheat sheet
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableEventTarget(event.target)) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "?") {
        event.preventDefault();
        setShortcutsOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleRetryLoad = useCallback(() => {
    resetLexiconBundleCache();
    setLoadError(null);
    setBundle(null);
    setReloadNonce((n) => n + 1);
  }, []);

  const handleFilterChange = useCallback((patch: Partial<StudyFilter>) => {
    setFilter((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetTriageFilter = useCallback(() => {
    setFilter(DEFAULT_TRIAGE_FILTER);
  }, []);

  const handleResetLibraryFilter = useCallback(() => {
    setFilter(DEFAULT_LIBRARY_FILTER);
  }, []);

  // Mode switch from nav chrome: entering Library from default "none" widens to "ALL"
  const handleNavModeChange = useCallback(
    (nextMode: StudyMode) => {
      if (nextMode === "library" && mode !== "library" && filter.status === "none") {
        setFilter((prev) => ({ ...prev, status: "ALL" }));
      }
      setMode(nextMode);
    },
    [mode, filter.status]
  );

  // Direct mode switch from child views (preserves current filter)
  const handleViewSwitchMode = useCallback((nextMode: StudyMode) => {
    setMode(nextMode);
  }, []);

  const handleSelectSidebarTrack = useCallback(
    (track: LexiconTrack) => {
      setFilter((prev) => ({
        ...prev,
        track,
        section: "",
        particle: "",
        trapGroup: "",
      }));
      setMode((prevMode) => (prevMode === "library" ? "library" : "triage"));
    },
    []
  );

  const handleLaunchParticle = useCallback((particle: string) => {
    setFilter({
      track: "PV",
      status: "ALL",
      section: "",
      particle,
      trapGroup: "",
      query: "",
    });
    setMode("triage");
  }, []);

  const handleLaunchTrap = useCallback((trapGroup: string) => {
    setFilter({
      track: "ED",
      status: "ALL",
      section: "",
      particle: "",
      trapGroup,
      query: "",
    });
    setMode("triage");
  }, []);

  const handleLaunchTrack = useCallback(
    (track: LexiconTrack) => {
      let hasUntouched = false;
      if (bundle) {
        for (let i = 0; i < bundle.items.length; i += 1) {
          const item = bundle.items[i];
          if (item.t !== track) continue;
          const st = store.progress[item.id]?.status ?? "none";
          if (st === "none") {
            hasUntouched = true;
            break;
          }
        }
      }
      setFilter({
        track,
        status: hasUntouched ? "none" : "ALL",
        section: "",
        particle: "",
        trapGroup: "",
        query: "",
      });
      setMode("triage");
    },
    [bundle, store.progress]
  );

  const handleUndo = useCallback(() => {
    store.undo();
  }, [store]);

  // Compute live sidebar & header summary stats in one pass
  const summary = useMemo(() => {
    const byTrack = {} as Record<
      LexiconTrack,
      { total: number; mastered: number }
    >;
    for (const track of LEXICON_TRACKS) {
      byTrack[track] = { total: 0, mastered: 0 };
    }

    if (!bundle) {
      return { masteredTotal: 0, dueCount: 0, byTrack };
    }

    let latestUpdatedAt = 0;
    for (const rec of Object.values(store.progress)) {
      if (rec.updatedAt > latestUpdatedAt) {
        latestUpdatedAt = rec.updatedAt;
      }
    }
    const evalNow = Math.max(clockTs, latestUpdatedAt);

    let masteredTotal = 0;
    let dueCount = 0;

    for (let i = 0; i < bundle.items.length; i += 1) {
      const item = bundle.items[i];
      const bucket = byTrack[item.t];
      bucket.total += 1;

      const rec = store.progress[item.id];
      const status = rec?.status ?? "none";
      if (status === "biliyorum" || status === "aktif") {
        bucket.mastered += 1;
        masteredTotal += 1;
      } else if (isDueForReview(rec, evalNow)) {
        dueCount += 1;
      }
    }

    return { masteredTotal, dueCount, byTrack };
  }, [bundle, store.progress, clockTs]);

  const todayTotal = store.todayChecked + store.todayReviewed;

  // Loading Skeleton
  if (!bundle && !loadError) {
    return (
      <div className="flex h-full w-full flex-col overflow-hidden bg-background text-foreground lg:flex-row">
        <aside className="hidden w-[256px] shrink-0 flex-col gap-4 border-r border-border bg-card/55 p-4 lg:flex">
          <div className="space-y-2">
            <div className="h-5 w-36 animate-pulse rounded bg-muted" />
            <div className="h-3.5 w-24 animate-pulse rounded bg-muted/80" />
          </div>
          <div className="space-y-2 pt-2">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-10 w-full animate-pulse rounded-xl bg-muted/70"
              />
            ))}
          </div>
          <div className="mt-2 space-y-2 border-t border-border/70 pt-4">
            {Array.from({ length: 7 }).map((_, idx) => (
              <div
                key={idx}
                className="h-7 w-full animate-pulse rounded-lg bg-muted/60"
              />
            ))}
          </div>
        </aside>

        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-card p-6">
            <div className="flex items-center justify-between">
              <div className="h-5 w-24 animate-pulse rounded-md bg-muted" />
              <div className="h-9 w-9 animate-pulse rounded-xl bg-muted" />
            </div>
            <div className="h-9 w-48 animate-pulse rounded-lg bg-muted" />
            <div className="h-4 w-full animate-pulse rounded bg-muted/80" />
            <div className="h-4 w-3/4 animate-pulse rounded bg-muted/70" />
            <div className="grid grid-cols-2 gap-2.5 pt-3">
              <div className="h-12 animate-pulse rounded-xl bg-muted/70" />
              <div className="h-12 animate-pulse rounded-xl bg-muted/70" />
            </div>
          </div>
          <p className="font-mono text-xs text-muted-foreground">
            9.452 kayıtlık sözlük hazırlanıyor…
          </p>
        </div>
      </div>
    );
  }

  // Error Retry Card
  if (loadError || !bundle) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-background p-6 text-foreground">
        <div className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-card p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-400">
            <AlertCircle className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-base font-bold text-foreground">
              Sözlük Verisi Yüklenemedi
            </h1>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {loadError ?? "Beklenmeyen bir ağ hatası oluştu."}
            </p>
          </div>
          <button
            type="button"
            onClick={handleRetryLoad}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-amber-500/60 bg-amber-500 px-4 py-2.5 text-sm font-bold text-zinc-950 transition-colors hover:bg-amber-400"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Tekrar Dene</span>
          </button>
        </div>
      </div>
    );
  }

  const navItems: ReadonlyArray<{
    id: StudyMode;
    desktopLabel: string;
    mobileLabel: string;
    testId: string;
    icon: typeof Layers;
    badge?: number;
  }> = [
    {
      id: "triage",
      desktopLabel: "Kartla Tara",
      mobileLabel: "Tara",
      testId: "studio-nav-triage",
      icon: Layers,
    },
    {
      id: "review",
      desktopLabel: "Akıllı Tekrar",
      mobileLabel: "Tekrar",
      testId: "studio-nav-review",
      icon: RotateCcw,
      badge: summary.dueCount,
    },
    {
      id: "library",
      desktopLabel: "Sözlük",
      mobileLabel: "Sözlük",
      testId: "studio-nav-library",
      icon: BookOpen,
    },
    {
      id: "guides",
      desktopLabel: "Rehber & Senkron",
      mobileLabel: "Rehber",
      testId: "studio-nav-guides",
      icon: Compass,
    },
  ];

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-background text-foreground lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden w-[256px] shrink-0 flex-col border-r border-border bg-card/55 lg:flex">
        {/* Header */}
        <div className="shrink-0 space-y-2.5 border-b border-border/80 px-4 py-3.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h1 className="text-sm font-bold tracking-tight text-foreground">
                İngilizce Stüdyosu
              </h1>
              <p className="font-mono text-[11px] text-muted-foreground">
                {bundle.total.toLocaleString("tr-TR")} kayıt
              </p>
            </div>

            {store.streakDays > 0 ? (
              <span
                title="Kesintisiz günlük çalışma serisi"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/12 px-2 py-1 font-mono text-[11px] font-bold text-amber-800 dark:text-amber-300"
              >
                <Flame className="h-3.5 w-3.5 text-amber-500" />
                {store.streakDays} gün
              </span>
            ) : (
              <span className="inline-flex shrink-0 items-center rounded-lg border border-border bg-background px-2 py-1 font-mono text-[11px] font-medium text-muted-foreground">
                Bugün: {todayTotal}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Hakim olunan</span>
            <span className="font-mono font-semibold text-foreground">
              {summary.masteredTotal.toLocaleString("tr-TR")} /{" "}
              {bundle.total.toLocaleString("tr-TR")}
            </span>
          </div>
        </div>

        {/* 4 Mode Nav Buttons */}
        <nav
          aria-label="Çalışma modları"
          className="shrink-0 space-y-1 border-b border-border/80 p-2.5"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={item.testId}
                aria-current={active ? "page" : undefined}
                onClick={() => handleNavModeChange(item.id)}
                className={cn(
                  "relative flex min-h-[42px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors",
                  active
                    ? "border-amber-500/45 bg-amber-500/12 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300"
                    : "border-transparent text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                )}
              >
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-amber-500"
                  />
                ) : null}
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.desktopLabel}</span>
                </span>
                {item.badge && item.badge > 0 ? (
                  <span className="rounded-md border border-amber-500/45 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-800 dark:text-amber-300">
                    {item.badge > 999 ? "999+" : item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* Track Overview List */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-2.5 py-2.5">
          <div className="mb-1.5 flex items-center justify-between px-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              İzlekler
            </span>
            {filter.track !== "ALL" ? (
              <button
                type="button"
                onClick={() =>
                  handleFilterChange({
                    track: "ALL",
                    section: "",
                    particle: "",
                    trapGroup: "",
                  })
                }
                className="text-[10px] font-semibold text-amber-700 hover:underline dark:text-amber-400"
              >
                Tümü
              </button>
            ) : null}
          </div>

          <div className="space-y-1">
            {LEXICON_TRACKS.map((track) => {
              const info = summary.byTrack[track];
              const pct =
                info.total > 0
                  ? Math.round((info.mastered / info.total) * 100)
                  : 0;
              const isSelected = filter.track === track;

              return (
                <button
                  key={track}
                  type="button"
                  title={`${TRACK_META[track].label} — ${info.mastered}/${info.total}`}
                  onClick={() => handleSelectSidebarTrack(track)}
                  className={cn(
                    "flex w-full flex-col gap-1.5 rounded-lg border px-2.5 py-1.5 text-left transition-colors",
                    isSelected
                      ? "border-amber-500/45 bg-amber-500/10"
                      : "border-transparent hover:bg-muted/60"
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={cn(
                          "inline-flex w-8 shrink-0 items-center justify-center rounded border px-1 py-0.5 font-mono text-[10px] font-bold leading-none",
                          TRACK_PILL_CLASSES[track]
                        )}
                      >
                        {track}
                      </span>
                      <span className="truncate text-[11px] font-medium text-foreground">
                        {TRACK_META[track].label}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                      {info.mastered}/{info.total}
                    </span>
                  </div>
                  <div className="h-[2px] w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Footer: Audio Settings + Shortcuts */}
        <div className="shrink-0 space-y-2.5 border-t border-border/80 bg-card/80 p-3">
          <div className="flex justify-center">
            <AudioSettingsPill
              accent={store.settings.accent}
              rate={store.settings.rate}
              onChangeAccent={(accent) => store.updateSettings({ accent })}
              onChangeRate={(rate) => store.updateSettings({ rate })}
            />
          </div>
          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            className="inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-amber-500/45 hover:text-foreground"
          >
            <Keyboard className="h-3.5 w-3.5" />
            <span>Kısayollar (?)</span>
          </button>
        </div>
      </aside>

      {/* Right Column (Full Width on Mobile): Mobile Top Strip + Main Stage + Mobile Bottom Bar */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {/* Mobile APK-Grade Top Strip */}
        <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border/80 bg-background/95 px-3 backdrop-blur lg:hidden">
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-sm font-bold tracking-tight text-foreground">
              {MODE_LABELS[mode]}
            </span>
            <span className="shrink-0 rounded-md border border-border bg-card px-1.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
              {summary.masteredTotal.toLocaleString("tr-TR")} /{" "}
              {bundle.total.toLocaleString("tr-TR")}
            </span>
          </div>

          <AudioSettingsPill
            compact
            accent={store.settings.accent}
            rate={store.settings.rate}
            onChangeAccent={(accent) => store.updateSettings({ accent })}
            onChangeRate={(rate) => store.updateSettings({ rate })}
          />
        </header>

        {/* Main Stage */}
        <div className="min-h-0 flex-1 overflow-hidden">
          {mode === "triage" ? (
            <TriageView
              bundle={bundle}
              progress={store.progress}
              settings={store.settings}
              filter={filter}
              undoStack={store.undoStack}
              onFilterChange={handleFilterChange}
              onResetFilter={handleResetTriageFilter}
              onSetStatus={store.setStatus}
              onUndo={handleUndo}
              onUpdateSettings={store.updateSettings}
              onSwitchMode={handleViewSwitchMode}
            />
          ) : null}

          {mode === "review" ? (
            <ReviewView
              bundle={bundle}
              progress={store.progress}
              settings={store.settings}
              filter={filter}
              undoStack={store.undoStack}
              onFilterChange={handleFilterChange}
              onApplySrsReview={store.applySrsReview}
              onSetStatus={store.setStatus}
              onUndo={handleUndo}
              onSwitchMode={handleViewSwitchMode}
            />
          ) : null}

          {mode === "library" ? (
            <LibraryView
              bundle={bundle}
              progress={store.progress}
              settings={store.settings}
              filter={filter}
              onFilterChange={handleFilterChange}
              onResetFilter={handleResetLibraryFilter}
              onSetStatus={store.setStatus}
              onBulkSetStatus={store.bulkSetStatus}
              onSwitchMode={handleViewSwitchMode}
            />
          ) : null}

          {mode === "guides" ? (
            <GuidesSyncView
              bundle={bundle}
              progress={store.progress}
              settings={store.settings}
              activity={store.activity}
              streakDays={store.streakDays}
              todayChecked={store.todayChecked}
              todayReviewed={store.todayReviewed}
              onLaunchParticle={handleLaunchParticle}
              onLaunchTrap={handleLaunchTrap}
              onLaunchTrack={handleLaunchTrack}
              onSwitchMode={handleViewSwitchMode}
              onUpdateSettings={store.updateSettings}
              onMergeProgress={store.mergeProgress}
              onResetAll={store.resetAllProgress}
            />
          ) : null}
        </div>

        {/* Mobile APK-Grade 4-Tab Bottom Bar */}
        <nav
          data-testid="english-mobile-bottom-nav"
          aria-label="Alt çalışma menüsü"
          className="grid shrink-0 grid-cols-4 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => handleNavModeChange(item.id)}
                className={cn(
                  "relative flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 transition-colors touch-manipulation select-none",
                  active
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-0 h-0.5 w-8 rounded-full transition-opacity",
                    active ? "bg-amber-500 opacity-100" : "opacity-0"
                  )}
                />
                <span className="relative flex items-center justify-center">
                  <Icon className="h-5 w-5" />
                  {item.badge && item.badge > 0 ? (
                    <span className="absolute -right-3.5 -top-1.5 min-w-[18px] rounded-full bg-amber-500 px-1 text-center font-mono text-[9px] font-bold leading-4 text-zinc-950">
                      {item.badge > 99 ? "99+" : item.badge}
                    </span>
                  ) : null}
                </span>
                <span className="text-[11px] font-semibold leading-tight">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Keyboard Shortcuts Modal */}
      <Dialog open={shortcutsOpen} onOpenChange={setShortcutsOpen}>
        <DialogContent className="max-w-lg rounded-2xl border-border bg-card p-5 sm:p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold tracking-tight">
              Klavye Kısayolları
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Masaüstünde kartları ve sözlüğü fare kullanmadan yüksek hızda
              yönetin.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-1">
            {SHORTCUT_GROUPS.map((group) => (
              <div key={group.title} className="space-y-2">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-400">
                  {group.title}
                </p>
                <div className="divide-y divide-border/70 rounded-xl border border-border bg-background/70">
                  {group.items.map((shortcut) => (
                    <div
                      key={shortcut.label}
                      className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                    >
                      <span className="text-foreground/90">
                        {shortcut.label}
                      </span>
                      <div className="flex shrink-0 items-center gap-1">
                        {shortcut.keys.map((k) => (
                          <kbd
                            key={k}
                            className="inline-flex min-w-[24px] items-center justify-center rounded-md border border-border bg-card px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground shadow-2xs"
                          >
                            {k}
                          </kbd>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
