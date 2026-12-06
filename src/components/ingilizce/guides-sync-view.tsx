"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCopy,
  CloudUpload,
  Compass,
  Download,
  Eye,
  EyeOff,
  FileText,
  Flame,
  FolderSync,
  Github,
  Loader2,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  PARTICLE_GUIDES,
  TRACK_META,
  TRAP_GUIDES,
} from "@/lib/ingilizce/lexicon-loader";
import { isDueForReview, isLeech } from "@/lib/ingilizce/srs";
import { getLocalDayKey } from "@/lib/ingilizce/storage";
import {
  exportAgentSummary,
  exportProgressJson,
  getStoredGithubToken,
  importVaultMarkdown,
  parseProgressJson,
  setStoredGithubToken,
  syncWithGitHubRepo,
} from "@/lib/ingilizce/sync";
import {
  LEXICON_TRACKS,
  type ActivityMap,
  type EnglishSettings,
  type LexiconBundle,
  type LexiconItem,
  type LexiconTrack,
  type ProgressRecord,
  type StudyMode,
} from "@/lib/ingilizce/types";
import { formatItemCode, TRACK_PILL_CLASSES } from "./status-tokens";

export interface GuidesSyncViewProps {
  bundle: LexiconBundle;
  progress: Record<string, ProgressRecord>;
  settings: EnglishSettings;
  activity: ActivityMap;
  streakDays: number;
  todayChecked: number;
  todayReviewed: number;
  onLaunchParticle: (particle: string) => void;
  onLaunchTrap: (trapGroup: string) => void;
  onLaunchTrack: (track: LexiconTrack) => void;
  onSwitchMode: (mode: StudyMode) => void;
  onUpdateSettings: (patch: Partial<EnglishSettings>) => void;
  onMergeProgress: (
    progress: Record<string, ProgressRecord>,
    activity?: ActivityMap,
    mode?: "merge" | "replace"
  ) => { added: number; updated: number } | void;
  onResetAll: () => void;
}

type GuidesSubTab = "tactics" | "progress" | "sync";

interface TrackBreakdown {
  track: LexiconTrack;
  total: number;
  aktif: number;
  biliyorum: number;
  eminDegilim: number;
  bilmiyorum: number;
  none: number;
}

const DEFAULT_GH_OWNER = "smitelagwar";
const DEFAULT_GH_REPO = "ikinci-beyin";
const DEFAULT_GH_BRANCH = "main";
const DEFAULT_GH_PATH = "projects/ingilizce/web-progress.json";

const SHORT_WEEKDAYS_TR = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];

function stripLeadingIcon(text: string): string {
  return text.replace(/^[❌✅]\s*/, "").trim();
}

function formatSyncDate(ts?: number): string {
  if (!ts) return "Henüz eşitlenmedi";
  try {
    return new Intl.DateTimeFormat("tr-TR", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(ts));
  } catch {
    return new Date(ts).toLocaleString("tr-TR");
  }
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea fallback.
    }
  }
  if (typeof document === "undefined") return false;
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "true");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  try {
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    document.body.removeChild(area);
    return false;
  }
}

export function GuidesSyncView({
  bundle,
  progress,
  settings,
  activity,
  streakDays,
  todayChecked,
  todayReviewed,
  onLaunchParticle,
  onLaunchTrap,
  onLaunchTrack,
  onSwitchMode,
  onUpdateSettings,
  onMergeProgress,
  onResetAll,
}: GuidesSyncViewProps) {
  const [activeTab, setActiveTab] = useState<GuidesSubTab>("tactics");
  const [nowTs] = useState<number>(() => Date.now());

  // Sync & Backup local UI states
  const mdInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const [lastMdImport, setLastMdImport] = useState<{
    files: number;
    count: number;
    tracks: string[];
  } | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [jsonImportMode, setJsonImportMode] = useState<"merge" | "replace">(
    "merge"
  );

  // GitHub Sync states
  const [ghOwner, setGhOwner] = useState(
    () => settings.githubSync?.owner ?? DEFAULT_GH_OWNER
  );
  const [ghRepo, setGhRepo] = useState(
    () => settings.githubSync?.repo ?? DEFAULT_GH_REPO
  );
  const [ghBranch, setGhBranch] = useState(
    () => settings.githubSync?.branch ?? DEFAULT_GH_BRANCH
  );
  const [ghPath, setGhPath] = useState(
    () => settings.githubSync?.path ?? DEFAULT_GH_PATH
  );
  const [ghToken, setGhToken] = useState(() => getStoredGithubToken());
  const [showToken, setShowToken] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncReport, setLastSyncReport] = useState<{
    added: number;
    updated: number;
    created: boolean;
    syncedAt: number;
    commitSha?: string;
  } | null>(null);

  // Danger zone reset confirmation
  const [confirmReset, setConfirmReset] = useState(false);

  // Precompute all statistics in a single O(N) pass
  const stats = useMemo(() => {
    const byTrack = {} as Record<LexiconTrack, TrackBreakdown>;
    for (const track of LEXICON_TRACKS) {
      byTrack[track] = {
        track,
        total: 0,
        aktif: 0,
        biliyorum: 0,
        eminDegilim: 0,
        bilmiyorum: 0,
        none: 0,
      };
    }

    const particleTotals: Record<string, { total: number; mastered: number }> =
      {};
    for (const g of PARTICLE_GUIDES) {
      particleTotals[g.particle] = { total: 0, mastered: 0 };
    }

    const trapTotals: Record<string, { total: number; mastered: number }> = {};
    for (const g of TRAP_GUIDES) {
      trapTotals[g.id] = { total: 0, mastered: 0 };
    }

    let latestUpdatedAt = 0;
    for (const rec of Object.values(progress)) {
      if (rec.updatedAt > latestUpdatedAt) {
        latestUpdatedAt = rec.updatedAt;
      }
    }
    const evalNow = Math.max(nowTs, latestUpdatedAt);

    let scanned = 0;
    let aktifCount = 0;
    let biliyorumCount = 0;
    let eminDegilimCount = 0;
    let bilmiyorumCount = 0;
    let dueCount = 0;

    const weakCandidates: Array<{
      item: LexiconItem;
      rec: ProgressRecord;
      leech: boolean;
      dueTs: number;
    }> = [];

    for (let i = 0; i < bundle.items.length; i += 1) {
      const item = bundle.items[i];
      const rec = progress[item.id];
      const status = rec?.status ?? "none";
      const trackBucket = byTrack[item.t];
      trackBucket.total += 1;

      const isMastered = status === "biliyorum" || status === "aktif";
      if (status !== "none") scanned += 1;

      if (status === "aktif") {
        trackBucket.aktif += 1;
        aktifCount += 1;
      } else if (status === "biliyorum") {
        trackBucket.biliyorum += 1;
        biliyorumCount += 1;
      } else if (status === "emin-degilim") {
        trackBucket.eminDegilim += 1;
        eminDegilimCount += 1;
        if (rec) {
          if (isDueForReview(rec, evalNow)) dueCount += 1;
          weakCandidates.push({
            item,
            rec,
            leech: isLeech(rec),
            dueTs: rec.srs?.due ?? rec.updatedAt,
          });
        }
      } else if (status === "bilmiyorum") {
        trackBucket.bilmiyorum += 1;
        bilmiyorumCount += 1;
        if (rec) {
          if (isDueForReview(rec, evalNow)) dueCount += 1;
          weakCandidates.push({
            item,
            rec,
            leech: isLeech(rec),
            dueTs: rec.srs?.due ?? rec.updatedAt,
          });
        }
      } else {
        trackBucket.none += 1;
      }

      if (item.pt && particleTotals[item.pt]) {
        particleTotals[item.pt].total += 1;
        if (isMastered) particleTotals[item.pt].mastered += 1;
      }

      if (item.tg && trapTotals[item.tg]) {
        trapTotals[item.tg].total += 1;
        if (isMastered) trapTotals[item.tg].mastered += 1;
      }
    }

    weakCandidates.sort((a, b) => {
      if (a.leech !== b.leech) return a.leech ? -1 : 1;
      if (a.rec.status !== b.rec.status) {
        return a.rec.status === "bilmiyorum" ? -1 : 1;
      }
      return a.dueTs - b.dueTs;
    });

    return {
      scanned,
      aktifCount,
      biliyorumCount,
      knownTotal: aktifCount + biliyorumCount,
      weakTotal: eminDegilimCount + bilmiyorumCount,
      dueCount,
      byTrack,
      particleTotals,
      trapTotals,
      weakPreview: weakCandidates.slice(0, 12),
    };
  }, [bundle.items, progress, nowTs]);

  // 14-day daily activity strip
  const activityStrip = useMemo(() => {
    const base = new Date(nowTs);
    const days: Array<{
      key: string;
      dayNum: string;
      weekday: string;
      checked: number;
      reviewed: number;
      total: number;
      isToday: boolean;
    }> = [];

    let maxTotal = 1;
    let sumChecked = 0;
    let sumReviewed = 0;

    for (let offset = 13; offset >= 0; offset -= 1) {
      const d = new Date(
        base.getFullYear(),
        base.getMonth(),
        base.getDate() - offset
      );
      const key = getLocalDayKey(d.getTime());
      const entry = activity[key];
      const checked = entry?.checked ?? 0;
      const reviewed = entry?.reviewed ?? 0;
      const total = checked + reviewed;
      if (total > maxTotal) maxTotal = total;
      sumChecked += checked;
      sumReviewed += reviewed;

      days.push({
        key,
        dayNum: String(d.getDate()),
        weekday: SHORT_WEEKDAYS_TR[d.getDay()] ?? "",
        checked,
        reviewed,
        total,
        isToday: offset === 0,
      });
    }

    return { days, maxTotal, sumChecked, sumReviewed };
  }, [activity, nowTs]);

  const handleMarkdownImport = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    const aggregated: Record<string, ProgressRecord> = {};
    const tracks = new Set<string>();
    let totalMatched = 0;

    try {
      for (const file of files) {
        const text = await file.text();
        const res = importVaultMarkdown(file.name, text);
        if (res.count > 0) {
          Object.assign(aggregated, res.records);
          totalMatched += res.count;
          if (res.detectedTrack && res.detectedTrack !== "UNKNOWN") {
            tracks.add(res.detectedTrack);
          }
        }
      }

      if (totalMatched === 0) {
        toast.info(
          "Seçilen Markdown dosyalarında işaretli kayıt bulunamadı (Durum sütunu boş olabilir)."
        );
      } else {
        const merged = onMergeProgress(aggregated, undefined, "merge");
        const trackList = Array.from(tracks);
        setLastMdImport({
          files: files.length,
          count: totalMatched,
          tracks: trackList,
        });
        const detail =
          merged && typeof merged === "object"
            ? ` (+${merged.added} yeni, ${merged.updated} güncel)`
            : "";
        toast.success(
          `${totalMatched} kayıt ${files.length} Markdown dosyasından içe aktarıldı${detail}.`
        );
      }
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Markdown dosyaları okunurken bir hata oluştu."
      );
    } finally {
      event.target.value = "";
    }
  };

  const handleCopyAgentSummary = async () => {
    const summary = exportAgentSummary(bundle, progress);
    const ok = await copyTextToClipboard(summary);
    if (ok) {
      setCopiedSummary(true);
      toast.success(
        "Yapay zekâ çalışma özeti panoya kopyalandı. Doğrudan sohbete yapıştırabilirsiniz."
      );
      window.setTimeout(() => setCopiedSummary(false), 2500);
    } else {
      toast.error("Panoya kopyalanamadı. Tarayıcı pano iznini kontrol edin.");
    }
  };

  const handleDownloadJson = () => {
    const json = exportProgressJson(progress, settings, activity);
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `ingilizce-ilerleme-${getLocalDayKey()}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    toast.success("JSON yedek dosyası indirildi.");
  };

  const handleJsonImport = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const raw = await file.text();
      const parsed = parseProgressJson(raw);
      const result = onMergeProgress(
        parsed.progress,
        parsed.activity,
        jsonImportMode
      );
      if (parsed.settings) {
        onUpdateSettings(parsed.settings);
      }

      const count = Object.keys(parsed.progress).length;
      if (jsonImportMode === "replace") {
        toast.success(
          `JSON yedeği yüklendi: ${count.toLocaleString("tr-TR")} kayıt mevcut verinin üzerine yazıldı.`
        );
      } else {
        const added = result?.added ?? count;
        const updated = result?.updated ?? 0;
        toast.success(
          `JSON yedeği birleştirildi: ${added} yeni, ${updated} güncellenen kayıt.`
        );
      }
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "JSON yedeği içe aktarılırken hata oluştu."
      );
    } finally {
      event.target.value = "";
    }
  };

  const handleTokenChange = (nextToken: string) => {
    setGhToken(nextToken);
    setStoredGithubToken(nextToken);
  };

  const handleGithubSync = async () => {
    setSyncError(null);
    const trimmedToken = ghToken.trim();
    setStoredGithubToken(trimmedToken);

    if (!trimmedToken) {
      const msg = "Lütfen önce geçerli bir GitHub PAT girin.";
      setSyncError(msg);
      toast.error(msg);
      return;
    }

    setSyncing(true);
    try {
      const result = await syncWithGitHubRepo({
        token: trimmedToken,
        owner: ghOwner,
        repo: ghRepo,
        branch: ghBranch,
        path: ghPath,
        localProgress: progress,
        localActivity: activity,
        settings,
      });

      onMergeProgress(result.mergedProgress, result.mergedActivity, "replace");
      onUpdateSettings({
        githubSync: {
          owner: ghOwner.trim(),
          repo: ghRepo.trim(),
          branch: ghBranch.trim() || DEFAULT_GH_BRANCH,
          path: ghPath.trim().replace(/^\/+/, ""),
          lastSyncedAt: result.syncedAt,
        },
      });
      setLastSyncReport({
        added: result.added,
        updated: result.updated,
        created: result.created,
        syncedAt: result.syncedAt,
        commitSha: result.commitSha,
      });

      toast.success(
        result.created
          ? "GitHub üzerinde ilk senkron dosyası oluşturuldu."
          : `GitHub eşitlendi: +${result.added} yeni, ${result.updated} güncellenen kayıt.`
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "GitHub eşitlemesi sırasında beklenmeyen bir hata oluştu.";
      setSyncError(msg);
      toast.error(msg);
    } finally {
      setSyncing(false);
    }
  };

  const knownPct =
    bundle.total > 0 ? Math.round((stats.knownTotal / bundle.total) * 100) : 0;

  return (
    <div className="h-full overflow-y-auto overscroll-y-contain bg-background">
      {/* Sticky Sub-Tab Header */}
      <div className="sticky top-0 z-20 border-b border-border/80 bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div
            role="tablist"
            aria-label="Rehber ve senkronizasyon bölümleri"
            className="grid w-full grid-cols-3 gap-1.5 sm:inline-flex sm:w-auto"
          >
            {(
              [
                { id: "tactics", label: "Taktik Rehberi", shortLabel: "Taktikler", icon: Compass },
                { id: "progress", label: "İlerleme", shortLabel: "İlerleme", icon: BarChart3 },
                { id: "sync", label: "Yedek & Senkron", shortLabel: "Senkron", icon: FolderSync },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  data-testid={`guides-tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors sm:gap-2 sm:px-4 sm:text-sm",
                    isActive
                      ? "border-amber-500/60 bg-amber-500/12 text-amber-700 dark:border-amber-500/50 dark:bg-amber-500/15 dark:text-amber-300"
                      : "border-transparent bg-muted/50 text-muted-foreground hover:border-border hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="sm:hidden">{tab.shortLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="hidden items-center gap-2 font-mono text-xs text-muted-foreground md:flex">
            <span>{stats.knownTotal.toLocaleString("tr-TR")} bilinen</span>
            <span aria-hidden="true">·</span>
            <span>{stats.weakTotal.toLocaleString("tr-TR")} tekrar</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-5 pb-12 sm:px-6 sm:py-6">
        {/* ================= TAB 1: TAKTİK REHBERİ ================= */}
        {activeTab === "tactics" ? (
          <div className="space-y-8">
            {/* Section 1: Particle Kod Çözme Sistemi */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div className="space-y-1">
                  <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-400">
                    Phrasal Verbs · 8 Çekirdek Edat
                  </p>
                  <h2 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
                    Particle Kod Çözme Sistemi
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Fiilleri tek tek ezberlemek yerine edatın taşıdığı temel yönü
                    ve film bağlamındaki hissini çöz.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {PARTICLE_GUIDES.map((guide) => {
                  const counts = stats.particleTotals[guide.particle] ?? {
                    total: 0,
                    mastered: 0,
                  };
                  const pct =
                    counts.total > 0
                      ? Math.round((counts.mastered / counts.total) * 100)
                      : 0;

                  return (
                    <article
                      key={guide.id}
                      className="flex flex-col justify-between gap-3.5 rounded-xl border border-border bg-card p-4 transition-colors hover:border-amber-500/40"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center rounded-md border border-amber-500/40 bg-amber-500/12 px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-amber-800 dark:text-amber-300">
                            {guide.particle.toUpperCase()}
                          </span>
                          <span className="font-mono text-xs text-muted-foreground">
                            {counts.mastered}/{counts.total} hakim (%{pct})
                          </span>
                        </div>

                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>

                        <p className="text-sm font-semibold leading-snug text-foreground">
                          {guide.coreModel}
                        </p>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {guide.movieHint}
                        </p>

                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {guide.examples.map((ex) => (
                            <span
                              key={ex}
                              className="rounded border border-border/80 bg-muted/60 px-2 py-0.5 font-mono text-[11px] font-medium text-foreground"
                            >
                              {ex}
                            </span>
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onLaunchParticle(guide.particle)}
                        className="inline-flex min-h-[44px] w-full items-center justify-between rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:border-amber-500/60 hover:bg-amber-500/10 hover:text-amber-800 dark:hover:text-amber-300"
                      >
                        <span>
                          {guide.particle.toUpperCase()} Kartlarını Çalış (
                          {counts.total})
                        </span>
                        <ArrowRight className="h-4 w-4 shrink-0" />
                      </button>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Section 2: 6 Türkçe Çeviri Tuzağı */}
            <section className="space-y-4">
              <div className="space-y-1">
                <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-400">
                  Doğal Eşdizimler · Çeviri Tuzakları
                </p>
                <h2 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
                  6 Türkçe Çeviri Tuzağı
                </h2>
                <p className="text-sm text-muted-foreground">
                  Türkçeden kelime kelime çevirince doğallığı bozan 6 ana blok.
                  Doğru eşdizimi tek kalıp olarak yerleştir.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {TRAP_GUIDES.map((trap) => {
                  const counts = stats.trapTotals[trap.id] ?? {
                    total: 0,
                    mastered: 0,
                  };
                  const pct =
                    counts.total > 0
                      ? Math.round((counts.mastered / counts.total) * 100)
                      : 0;

                  return (
                    <article
                      key={trap.id}
                      className="flex flex-col justify-between gap-3.5 rounded-xl border border-border bg-card p-4 transition-colors hover:border-amber-500/40"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-foreground">
                            {trap.title}
                          </h3>
                          <span className="shrink-0 font-mono text-xs text-muted-foreground">
                            {counts.mastered}/{counts.total}
                          </span>
                        </div>

                        <div className="space-y-2">
                          <div className="rounded-lg border border-rose-500/25 bg-rose-500/8 px-3 py-2 text-xs leading-relaxed text-rose-800 dark:text-rose-300">
                            <span className="mr-1.5 font-mono font-bold uppercase tracking-wide">
                              ❌ Yanlış:
                            </span>
                            <span className="font-mono">
                              {stripLeadingIcon(trap.wrong)}
                            </span>
                          </div>
                          <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/8 px-3 py-2 text-xs leading-relaxed text-emerald-800 dark:text-emerald-300">
                            <span className="mr-1.5 font-mono font-bold uppercase tracking-wide">
                              ✅ Doğru:
                            </span>
                            <span className="font-mono">
                              {stripLeadingIcon(trap.right)}
                            </span>
                          </div>
                        </div>

                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {trap.rule}
                        </p>

                        <div className="space-y-1">
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-emerald-500 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onLaunchTrap(trap.id)}
                        className="inline-flex min-h-[44px] w-full items-center justify-between rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:border-amber-500/60 hover:bg-amber-500/10 hover:text-amber-800 dark:hover:text-amber-300"
                      >
                        <span>Tuzağı Çalış ({counts.total})</span>
                        <ArrowRight className="h-4 w-4 shrink-0" />
                      </button>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Section 3: Ayrılabilirlik & 5 Dakikalık Çalışma Protokolü */}
            <section className="rounded-xl border border-border bg-card p-5">
              <div className="mb-4 flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400">
                  <BookOpen className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-foreground">
                    Ayrılabilirlik &amp; 5 Dakikalık Çalışma Protokolü
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Kısa, yüksek verimli günlük pratik kuralları
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="space-y-2 rounded-lg border border-border/80 bg-background/70 p-3.5">
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                    1 · Zamir Kuralı
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Ayrılabilen phrasal verb&apos;lerde nesne{" "}
                    <strong className="text-foreground">zamir</strong> ise (
                    <code className="font-mono">it, him, her, them</code>) daima
                    araya girer:
                  </p>
                  <div className="space-y-1 font-mono text-xs">
                    <div className="text-emerald-700 dark:text-emerald-400">
                      ✅ figure it out / turn it off
                    </div>
                    <div className="text-rose-700 dark:text-rose-400">
                      ❌ figure out it / turn off it
                    </div>
                  </div>
                </div>

                <div className="space-y-2 rounded-lg border border-border/80 bg-background/70 p-3.5">
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                    2 · 3 Parçalılar Ayrılmaz
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Üç parçalı kalıplarda zamir her zaman en sona gelir, öbek
                    asla bölünmez:
                  </p>
                  <div className="space-y-1 font-mono text-xs">
                    <div className="text-emerald-700 dark:text-emerald-400">
                      ✅ run out of it · put up with him
                    </div>
                    <div className="text-muted-foreground">
                      look forward to · come up with · get away with
                    </div>
                  </div>
                </div>

                <div className="space-y-2 rounded-lg border border-border/80 bg-background/70 p-3.5">
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                    3 · 5 Dk &amp; Minimal Pair
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Önce <strong className="text-foreground">Akıllı Tekrar</strong>{" "}
                    kuyruğunu temizle (2 dk), sonra 20&apos;lik{" "}
                    <strong className="text-foreground">Tara</strong> paketi aç
                    (2 dk), son 1 dk kritik çiftleri{" "}
                    <code className="font-mono">0.75×</code> sesli tekrarla:{" "}
                    <span className="font-mono text-foreground">
                      make a mistake / depend on
                    </span>
                    .
                  </p>
                </div>
              </div>
            </section>
          </div>
        ) : null}

        {/* ================= TAB 2: İLERLEME ================= */}
        {activeTab === "progress" ? (
          <div className="space-y-6">
            {/* 4 KPI Cards */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="rounded-xl border border-border bg-card p-4">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Taranan
                </p>
                <p className="mt-1.5 font-mono text-2xl font-bold text-foreground">
                  {stats.scanned.toLocaleString("tr-TR")}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  / {bundle.total.toLocaleString("tr-TR")} · Bugün +
                  {todayChecked}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-card p-4">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Biliyorum + Aktif
                </p>
                <p className="mt-1.5 font-mono text-2xl font-bold text-foreground">
                  {stats.knownTotal.toLocaleString("tr-TR")}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  %{knownPct} · {stats.aktifCount.toLocaleString("tr-TR")} aktif
                </p>
              </div>

              <div className="rounded-xl border border-border bg-card p-4">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  Tekrar Havuzu
                </p>
                <p className="mt-1.5 font-mono text-2xl font-bold text-foreground">
                  {stats.weakTotal.toLocaleString("tr-TR")}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {stats.dueCount.toLocaleString("tr-TR")} kartın vadesi geldi
                </p>
              </div>

              <div className="rounded-xl border border-border bg-card p-4">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Aktif Seri
                </p>
                <p className="mt-1.5 flex items-center gap-1.5 font-mono text-2xl font-bold text-foreground">
                  {streakDays > 0 ? (
                    <Flame className="h-5 w-5 text-amber-500" />
                  ) : null}
                  {streakDays} gün
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Bugün {todayReviewed} SRS tekrarı
                </p>
              </div>
            </div>

            {/* Per-Track Breakdown */}
            <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-foreground">
                    İzlek Bazlı İlerleme
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Doğrudan çalışmak istediğin seviyeye veya gruba tıkla.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-sky-500" />
                    Aktif
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    Biliyorum
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                    Emin Değilim
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-rose-500" />
                    Bilmiyorum
                  </span>
                </div>
              </div>

              <div className="divide-y divide-border/70">
                {LEXICON_TRACKS.map((track) => {
                  const row = stats.byTrack[track];
                  const meta = TRACK_META[track];
                  const known = row.aktif + row.biliyorum;
                  const pct =
                    row.total > 0 ? Math.round((known / row.total) * 100) : 0;
                  const aktifW = row.total > 0 ? (row.aktif / row.total) * 100 : 0;
                  const biliyorumW =
                    row.total > 0 ? (row.biliyorum / row.total) * 100 : 0;
                  const eminW =
                    row.total > 0 ? (row.eminDegilim / row.total) * 100 : 0;
                  const bilmW =
                    row.total > 0 ? (row.bilmiyorum / row.total) * 100 : 0;

                  return (
                    <button
                      key={track}
                      type="button"
                      onClick={() => onLaunchTrack(track)}
                      className="group flex min-h-[56px] w-full flex-col gap-2 py-3 text-left transition-colors hover:bg-muted/40 sm:px-2"
                    >
                      <div className="flex w-full items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={cn(
                              "inline-flex w-10 shrink-0 items-center justify-center rounded border px-1.5 py-0.5 font-mono text-[11px] font-bold",
                              TRACK_PILL_CLASSES[track]
                            )}
                          >
                            {track}
                          </span>
                          <span className="truncate text-sm font-semibold text-foreground group-hover:text-amber-700 dark:group-hover:text-amber-300">
                            {meta.label}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-2 font-mono text-xs text-muted-foreground">
                          <span className="text-foreground">
                            {known.toLocaleString("tr-TR")}
                          </span>
                          <span>/ {row.total.toLocaleString("tr-TR")}</span>
                          <span className="w-9 text-right text-[11px]">
                            %{pct}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100" />
                        </div>
                      </div>

                      <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted">
                        {aktifW > 0 ? (
                          <div
                            className="h-full bg-sky-500"
                            style={{ width: `${aktifW}%` }}
                          />
                        ) : null}
                        {biliyorumW > 0 ? (
                          <div
                            className="h-full bg-emerald-500"
                            style={{ width: `${biliyorumW}%` }}
                          />
                        ) : null}
                        {eminW > 0 ? (
                          <div
                            className="h-full bg-amber-500"
                            style={{ width: `${eminW}%` }}
                          />
                        ) : null}
                        {bilmW > 0 ? (
                          <div
                            className="h-full bg-rose-500"
                            style={{ width: `${bilmW}%` }}
                          />
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 14-Day Daily Activity Strip */}
            <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-foreground">
                    Son 14 Günlük Çalışma Ritmi
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Son 14 günde{" "}
                    <strong className="font-mono text-foreground">
                      {activityStrip.sumChecked}
                    </strong>{" "}
                    tarama ·{" "}
                    <strong className="font-mono text-foreground">
                      {activityStrip.sumReviewed}
                    </strong>{" "}
                    SRS tekrarı
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-sm bg-amber-500" />
                    Tarama
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-sm bg-emerald-500" />
                    Tekrar
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-14 items-end gap-1.5 sm:gap-2">
                {activityStrip.days.map((day) => {
                  const totalPct =
                    day.total > 0
                      ? Math.max(10, Math.round((day.total / activityStrip.maxTotal) * 100))
                      : 0;
                  const revShare =
                    day.total > 0 ? (day.reviewed / day.total) * 100 : 0;
                  const chkShare =
                    day.total > 0 ? (day.checked / day.total) * 100 : 0;

                  return (
                    <div
                      key={day.key}
                      title={`${day.key}: ${day.checked} tarama, ${day.reviewed} tekrar`}
                      className="flex flex-col items-center gap-1.5"
                    >
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {day.total > 0 ? day.total : ""}
                      </span>
                      <div className="flex h-24 w-full items-end rounded-md bg-muted/60 p-0.5">
                        {day.total > 0 ? (
                          <div
                            className="flex w-full flex-col justify-end overflow-hidden rounded-[4px]"
                            style={{ height: `${totalPct}%` }}
                          >
                            {revShare > 0 ? (
                              <div
                                className="w-full bg-emerald-500"
                                style={{ height: `${revShare}%` }}
                              />
                            ) : null}
                            {chkShare > 0 ? (
                              <div
                                className="w-full bg-amber-500"
                                style={{ height: `${chkShare}%` }}
                              />
                            ) : null}
                          </div>
                        ) : (
                          <div className="h-0.5 w-full rounded bg-border/60" />
                        )}
                      </div>
                      <div className="flex flex-col items-center leading-tight">
                        <span
                          className={cn(
                            "font-mono text-[10px]",
                            day.isToday
                              ? "font-bold text-amber-600 dark:text-amber-400"
                              : "text-foreground"
                          )}
                        >
                          {day.dayNum}
                        </span>
                        <span className="hidden text-[9px] text-muted-foreground sm:inline">
                          {day.weekday}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Weak Spots Preview */}
            <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-foreground">
                    Takılanlar &amp; Bilmediklerim
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Öncelikli tekrar bekleyen en kritik ilk 12 kayıt
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSwitchMode("review")}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-amber-500/50 bg-amber-500/12 px-4 py-2 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-500/20 dark:text-amber-300"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Akıllı Tekrara Git</span>
                </button>
              </div>

              {stats.weakPreview.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border bg-background/60 p-6 text-center">
                  <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-500" />
                  <p className="mt-2 text-sm font-semibold text-foreground">
                    Tekrar havuzu tertemiz
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    &ldquo;Bilmiyorum&rdquo; veya &ldquo;Emin Değilim&rdquo;
                    işaretlediğin kelimeler burada öncelik sırasıyla görünür.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {stats.weakPreview.map(({ item, rec, leech }) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-3 rounded-lg border border-border/80 bg-background/70 p-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-foreground">
                            {item.w}
                          </span>
                          <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                            {formatItemCode(item)}
                          </span>
                        </div>
                        <p className="truncate text-xs text-muted-foreground">
                          {item.tr}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span
                          className={cn(
                            "rounded border px-2 py-0.5 text-[10px] font-semibold",
                            rec.status === "bilmiyorum"
                              ? "border-rose-500/35 bg-rose-500/12 text-rose-700 dark:text-rose-300"
                              : "border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-300"
                          )}
                        >
                          {rec.status === "bilmiyorum"
                            ? "Bilmiyorum"
                            : "Emin Değilim"}
                        </span>
                        {leech ? (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-rose-600 dark:text-rose-400">
                            <AlertTriangle className="h-3 w-3" />
                            {rec.srs?.lapses ?? 0} hata
                          </span>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : null}

        {/* ================= TAB 3: YEDEK & SENKRON ================= */}
        {activeTab === "sync" ? (
          <div className="space-y-5">
            {/* Row 1: Obsidian Markdown Import + AI Summary */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* Obsidian Markdown İçe Aktar */}
              <section className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    <h2 className="text-sm font-bold text-foreground">
                      Obsidian Markdown İçe Aktar
                    </h2>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Kasadaki{" "}
                    <code className="font-mono text-foreground">
                      A1-Kelimeler.md
                    </code>{" "}
                    ..{" "}
                    <code className="font-mono text-foreground">
                      C2-Kelimeler.md
                    </code>
                    ,{" "}
                    <code className="font-mono text-foreground">
                      Phrasal-Verbs-ve-Kaliplar.md
                    </code>{" "}
                    ve{" "}
                    <code className="font-mono text-foreground">
                      Dogal-Esdizimler.md
                    </code>{" "}
                    dosyalarını toplu seçip mevcut ilerlemeyle birleştir.
                  </p>
                  {lastMdImport ? (
                    <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/8 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-300">
                      Son aktarım: <strong>{lastMdImport.count}</strong> kayıt (
                      {lastMdImport.files} dosya
                      {lastMdImport.tracks.length > 0
                        ? ` · ${lastMdImport.tracks.join(", ")}`
                        : ""}
                      )
                    </div>
                  ) : null}
                </div>

                <div>
                  <input
                    ref={mdInputRef}
                    type="file"
                    accept=".md,text/markdown"
                    multiple
                    onChange={handleMarkdownImport}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    onClick={() => mdInputRef.current?.click()}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-amber-500/60 hover:bg-amber-500/10"
                  >
                    <Upload className="h-4 w-4" />
                    <span>Markdown Dosyaları Seç (.md)</span>
                  </button>
                </div>
              </section>

              {/* Yapay Zekâ Özeti Kopyala */}
              <section className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    <h2 className="text-sm font-bold text-foreground">
                      Yapay Zekâ Özeti Kopyala
                    </h2>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Tüm izlek sayılarını ve{" "}
                    <code className="font-mono text-foreground">
                      bilmiyorum
                    </code>{" "}
                    /{" "}
                    <code className="font-mono text-foreground">
                      emin değilim
                    </code>{" "}
                    kodlarını tek tıkla Markdown olarak kopyala; ChatGPT, Gemini
                    veya Antigravity&apos;ye yapıştırıp kişiselleştirilmiş pratik
                    iste.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCopyAgentSummary}
                  className={cn(
                    "inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors",
                    copiedSummary
                      ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "border-amber-500/50 bg-amber-500/12 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
                  )}
                >
                  {copiedSummary ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Kopyalandı</span>
                    </>
                  ) : (
                    <>
                      <ClipboardCopy className="h-4 w-4" />
                      <span>Çalışma Özetini Kopyala</span>
                    </>
                  )}
                </button>
              </section>
            </div>

            {/* Row 2: JSON Yedek İndir / Yükle */}
            <section className="space-y-4 rounded-xl border border-border bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-foreground">
                    JSON Yedek İndir &amp; Yükle
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Tüm SRS durumları, günlük aktivite ve tercihler tek JSON
                    dosyasında (GitHub PAT asla dışa aktarılmaz).
                  </p>
                </div>
                <span className="font-mono text-xs text-muted-foreground">
                  {Object.keys(progress).length.toLocaleString("tr-TR")} kayıt
                </span>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="inline-flex rounded-lg border border-border bg-background p-1">
                  <button
                    type="button"
                    onClick={() => setJsonImportMode("merge")}
                    className={cn(
                      "min-h-[38px] rounded-md px-3 text-xs font-semibold transition-colors",
                      jsonImportMode === "merge"
                        ? "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Birleştir (En Güncel)
                  </button>
                  <button
                    type="button"
                    onClick={() => setJsonImportMode("replace")}
                    className={cn(
                      "min-h-[38px] rounded-md px-3 text-xs font-semibold transition-colors",
                      jsonImportMode === "replace"
                        ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Üzerine Yaz
                  </button>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <input
                    ref={jsonInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleJsonImport}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    onClick={handleDownloadJson}
                    className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:border-amber-500/50 hover:bg-muted sm:flex-initial"
                  >
                    <Download className="h-4 w-4" />
                    <span>JSON İndir</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => jsonInputRef.current?.click()}
                    className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:border-amber-500/50 hover:bg-muted sm:flex-initial"
                  >
                    <Upload className="h-4 w-4" />
                    <span>JSON Yükle</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Row 3: Opsiyonel GitHub İkinci Beyin Senkronu */}
            <section className="space-y-4 rounded-xl border border-border bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Github className="h-4 w-4 text-foreground" />
                    <h2 className="text-sm font-bold text-foreground">
                      Opsiyonel GitHub İkinci Beyin Senkronu
                    </h2>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    İki yönlü, kayıt bazlı (en güncel zaman damgası kazanır)
                    senkronizasyon. Erişim anahtarı (PAT) yalnızca bu cihazın
                    yerel deposunda saklanır, sunucuya gönderilmez ve doğrudan{" "}
                    <code className="font-mono text-foreground">
                      api.github.com
                    </code>{" "}
                    adresine bağlanır.
                  </p>
                </div>
                <span className="shrink-0 rounded-md border border-border bg-background px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
                  Son eşitleme:{" "}
                  {formatSyncDate(
                    lastSyncReport?.syncedAt ??
                      settings.githubSync?.lastSyncedAt
                  )}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1.5">
                  <span className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Owner
                  </span>
                  <input
                    type="text"
                    value={ghOwner}
                    onChange={(e) => setGhOwner(e.target.value)}
                    placeholder={DEFAULT_GH_OWNER}
                    className="h-11 w-full rounded-lg border border-border bg-background px-3 font-mono text-sm text-foreground outline-none transition-colors focus:border-amber-500"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Repo
                  </span>
                  <input
                    type="text"
                    value={ghRepo}
                    onChange={(e) => setGhRepo(e.target.value)}
                    placeholder={DEFAULT_GH_REPO}
                    className="h-11 w-full rounded-lg border border-border bg-background px-3 font-mono text-sm text-foreground outline-none transition-colors focus:border-amber-500"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Branch
                  </span>
                  <input
                    type="text"
                    value={ghBranch}
                    onChange={(e) => setGhBranch(e.target.value)}
                    placeholder={DEFAULT_GH_BRANCH}
                    className="h-11 w-full rounded-lg border border-border bg-background px-3 font-mono text-sm text-foreground outline-none transition-colors focus:border-amber-500"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Dosya Yolu
                  </span>
                  <input
                    type="text"
                    value={ghPath}
                    onChange={(e) => setGhPath(e.target.value)}
                    placeholder={DEFAULT_GH_PATH}
                    className="h-11 w-full rounded-lg border border-border bg-background px-3 font-mono text-sm text-foreground outline-none transition-colors focus:border-amber-500"
                  />
                </label>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="ingilizce-gh-pat"
                    className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
                  >
                    GitHub PAT (Yalnızca bu cihazda)
                  </label>
                  {ghToken ? (
                    <button
                      type="button"
                      onClick={() => {
                        handleTokenChange("");
                        toast.info("Kayıtlı GitHub PAT bu cihazdan silindi.");
                      }}
                      className="text-xs font-medium text-muted-foreground underline-offset-2 hover:text-rose-600 hover:underline dark:hover:text-rose-400"
                    >
                      Anahtarı temizle
                    </button>
                  ) : null}
                </div>
                <div className="relative">
                  <input
                    id="ingilizce-gh-pat"
                    type={showToken ? "text" : "password"}
                    value={ghToken}
                    onChange={(e) => handleTokenChange(e.target.value)}
                    placeholder="github_pat_... (Contents: Read & Write)"
                    autoComplete="off"
                    className="h-11 w-full rounded-lg border border-border bg-background pl-3 pr-11 font-mono text-sm text-foreground outline-none transition-colors focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowToken((v) => !v)}
                    aria-label={showToken ? "Anahtarı gizle" : "Anahtarı göster"}
                    className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    {showToken ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {syncError ? (
                <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                  {syncError}
                </div>
              ) : null}

              {lastSyncReport ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/8 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-300">
                  <span>
                    {lastSyncReport.created
                      ? "Yeni uzak yedek oluşturuldu."
                      : `Birleştirildi: +${lastSyncReport.added} yeni · ${lastSyncReport.updated} güncel kayıt.`}
                  </span>
                  {lastSyncReport.commitSha ? (
                    <span className="font-mono text-[11px] opacity-80">
                      commit {lastSyncReport.commitSha.slice(0, 7)}
                    </span>
                  ) : null}
                </div>
              ) : null}

              <button
                type="button"
                disabled={syncing}
                onClick={handleGithubSync}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg border border-amber-500/60 bg-amber-500 px-4 py-2.5 text-sm font-bold text-zinc-950 transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {syncing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CloudUpload className="h-4 w-4" />
                )}
                <span>
                  {syncing
                    ? "GitHub ile Eşitleniyor..."
                    : "GitHub ile Senkronize Et"}
                </span>
              </button>
            </section>

            {/* Row 4: Kaynak Atıfları & Sıfırlama */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <section className="space-y-2 rounded-xl border border-border bg-card p-5">
                <h2 className="text-sm font-bold text-foreground">
                  Kaynak Atıfları ve Lisanslar
                </h2>
                <ul className="space-y-2 text-xs leading-relaxed text-muted-foreground">
                  <li>
                    <strong className="text-foreground">
                      CEFR-J Wordlist v1.6
                    </strong>{" "}
                    — Tokyo University of Foreign Studies (Tono Lab) temel A1–B2
                    sözcük dağılımı.
                  </li>
                  <li>
                    <strong className="text-foreground">
                      Octanove Vocabulary Profile C1/C2 v1.0
                    </strong>{" "}
                    — CC BY-SA 4.0 lisansı altında ileri düzey C1–C2 sözcük
                    envanteri.
                  </li>
                  <li>
                    Phrasal verbs, gündelik kalıplar ve eşdizimler kişisel
                    Türkçe taktik notlarıyla yapılandırılmıştır.
                  </li>
                </ul>
              </section>

              <section className="flex flex-col justify-between gap-4 rounded-xl border border-rose-500/30 bg-rose-500/5 p-5">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400">
                    <ShieldAlert className="h-4 w-4" />
                    <h2 className="text-sm font-bold">Tehlikeli Bölge</h2>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Bu cihazdaki tüm kelime durumlarını, SRS takvimini ve günlük
                    aktivite geçmişini kalıcı olarak temizler. Öncesinde JSON
                    yedek almanız önerilir.
                  </p>
                </div>

                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg border border-rose-500/40 bg-background px-4 py-2 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-500/12 dark:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Tüm İlerlemeyi Sıfırla</span>
                  </button>
                ) : (
                  <div className="space-y-2 rounded-lg border border-rose-500/40 bg-background p-3">
                    <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                      Emin misin? {stats.scanned.toLocaleString("tr-TR")}{" "}
                      işaretli kayıt ve seri geçmişi silinecek.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onResetAll();
                          setConfirmReset(false);
                          toast.success("Tüm İngilizce ilerleme verileri sıfırlandı.");
                        }}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg bg-rose-600 px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-rose-700"
                      >
                        Evet, Sıfırla
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg border border-border bg-muted px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted/80"
                      >
                        İptal
                      </button>
                    </div>
                  </div>
                )}
              </section>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
