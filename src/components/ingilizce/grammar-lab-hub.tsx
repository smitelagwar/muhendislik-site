"use client";

import { memo, useMemo, useState } from "react";
import { m } from "motion/react";
import {
  ArrowRight,
  Blocks,
  BookMarked,
  Check,
  Compass,
  Ear,
  Play,
  RefreshCw,
  Scale,
  Search,
  Split,
  X,
} from "lucide-react";
import { groupTopicLabsByCategory } from "@/lib/ingilizce/grammar-hub-architecture";
import {
  computeLabOverallStats,
  computeWeakCategoryBreakdown,
  formatSrsNextDueLabel,
  getAllActiveSrsEntries,
  getLabMethodTotalCount,
  GRAMMAR_LAB_METHODS,
} from "@/lib/ingilizce/grammar-lab-srs";
import {
  getTopicLabSolvedCount,
  GRAMMAR_TOPIC_LABS,
  searchTopicLabs,
} from "@/lib/ingilizce/grammar-lab-topics";
import type {
  GrammarLabMethodId,
  GrammarLabSnapshot,
} from "@/lib/ingilizce/grammar-lab-types";
import {
  GRAMMAR_LEVEL_IDS,
  type GrammarLevelId,
} from "@/lib/ingilizce/grammar-types";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import { EASE_OUT_EXPO, SPRING_BUTTON } from "@/lib/ingilizce/motion-presets";
import { cn } from "@/lib/utils";

export type GrammarLabSessionMode =
  | GrammarLabMethodId
  | "diagnostic"
  | `topic:${string}`;

export interface GrammarLabHubProps {
  snapshot: GrammarLabSnapshot;
  selectedLevel: GrammarLevelId | "ALL";
  hapticsEnabled: boolean;
  onChangeLevel: (level: GrammarLevelId | "ALL") => void;
  onStartSession: (mode: GrammarLabSessionMode) => void;
}

const METHOD_ICONS: Record<GrammarLabMethodId, typeof Scale> = {
  "meaning-first": Scale,
  "minimal-pairs": Split,
  transformation: RefreshCw,
  production: Blocks,
  "audio-pattern": Ear,
  "srs-notebook": BookMarked,
};

export const GrammarLabHub = memo(function GrammarLabHub({
  snapshot,
  selectedLevel,
  hapticsEnabled,
  onChangeLevel,
  onStartSession,
}: GrammarLabHubProps) {
  const [studioSection, setStudioSection] = useState<"methods" | "topics">(
    "methods"
  );
  const [topicQuery, setTopicQuery] = useState("");
  const [now] = useState(() => Date.now());

  const stats = useMemo(
    () => computeLabOverallStats(snapshot, now),
    [now, snapshot]
  );

  const weakCategories = useMemo(
    () =>
      computeWeakCategoryBreakdown(snapshot, now).filter(
        (c) => c.mistakeCount > 0 || c.activeSrsCount > 0
      ),
    [now, snapshot]
  );

  const activeSrsEntries = useMemo(
    () => getAllActiveSrsEntries(snapshot),
    [snapshot]
  );

  const filteredTopics = useMemo(
    () => searchTopicLabs(topicQuery, selectedLevel),
    [topicQuery, selectedLevel]
  );

  const groupedTopics = useMemo(
    () => groupTopicLabsByCategory(filteredTopics),
    [filteredTopics]
  );

  const nextUpcomingLabel =
    activeSrsEntries.length > 0
      ? formatSrsNextDueLabel(activeSrsEntries[0].nextDueAt, now)
      : null;

  const maxCategoryMistakes = weakCategories[0]?.mistakeCount ?? 1;

  const handleOpen = (mode: GrammarLabSessionMode) => {
    triggerHaptic("tap", hapticsEnabled);
    onStartSession(mode);
  };

  return (
    <div
      data-testid="grammar-lab-hub"
      className="mx-auto w-full max-w-[600px] space-y-7 lg:max-w-[1120px]"
    >
      {/* Top Focal Anchor Card: Due SRS OR Active Notebook OR 6-Question Diagnostic */}
      <div className="glass-card rounded-3xl p-6 sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 space-y-2">
            {stats.dueSrsCount > 0 ? (
              <>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[12px] font-semibold text-teal-700 tabular-nums dark:text-teal-300">
                  <span>Aralıklı Tekrar</span>
                  <span aria-hidden="true">·</span>
                  <span>{stats.dueSrsCount} yapı bugün hazır</span>
                </div>
                <h2 className="text-[22px] leading-tight font-semibold tracking-[-0.025em] text-balance text-foreground sm:text-[26px]">
                  Zayıf yapılarını yeni cümlelerle pekiştir
                </h2>
                <p className="max-w-2xl text-[14.5px] leading-relaxed text-muted-foreground">
                  Hata defterindeki yapılar ezberi kırmak için her tekrarda
                  farklı bir cümleyle sorulur.
                </p>
              </>
            ) : stats.activeSrsCount > 0 ? (
              <>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[12px] text-muted-foreground tabular-nums">
                  <span className="font-semibold text-teal-700 dark:text-teal-300">
                    Kişisel Hata Defteri
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{stats.activeSrsCount} aktif yapı</span>
                  <span aria-hidden="true">·</span>
                  <span>sıradaki tekrar {nextUpcomingLabel}</span>
                </div>
                <h2 className="text-[22px] leading-tight font-semibold tracking-[-0.025em] text-balance text-foreground sm:text-[26px]">
                  Tekrar takvimin güncel — istersen erken pekiştir
                </h2>
                <p className="max-w-2xl text-[14.5px] leading-relaxed text-muted-foreground">
                  1, 3, 7 ve 14 günlük aralıklı tekrar döngüsüyle zayıf
                  noktaların kalıcı refleks hâline gelir.
                </p>
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[12px] text-muted-foreground tabular-nums">
                  <span className="font-semibold text-teal-700 dark:text-teal-300">
                    Pratik Atölyesi
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>60 saniyelik tanı · 6 gramer kategorisi</span>
                </div>
                <h2 className="text-[22px] leading-tight font-semibold tracking-[-0.025em] text-balance text-foreground sm:text-[26px]">
                  Kişisel zayıf nokta haritanı çıkar
                </h2>
                <p className="max-w-2xl text-[14.5px] leading-relaxed text-muted-foreground">
                  6 kısa soruyla zamanlar, edatlar, artikeller ve kiplerdeki kör
                  noktalarını bul; hata defterin otomatik oluşsun.
                </p>
              </>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            {stats.dueSrsCount > 0 ? (
              <m.button
                type="button"
                whileTap={{ scale: 0.97 }}
                transition={SPRING_BUTTON}
                data-testid="grammar-lab-hero-cta"
                onClick={() => handleOpen("srs-notebook")}
                className="inline-flex min-h-[50px] items-center gap-2.5 rounded-2xl bg-primary px-6 text-[14.5px] font-semibold whitespace-nowrap text-primary-foreground shadow-xs transition-opacity hover:opacity-92"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>Tekrarı Başlat ({stats.dueSrsCount})</span>
              </m.button>
            ) : stats.activeSrsCount > 0 ? (
              <>
                <m.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  transition={SPRING_BUTTON}
                  data-testid="grammar-lab-hero-cta"
                  onClick={() => handleOpen("srs-notebook")}
                  className="inline-flex min-h-[50px] items-center gap-2.5 rounded-2xl bg-primary px-6 text-[14.5px] font-semibold whitespace-nowrap text-primary-foreground shadow-xs transition-opacity hover:opacity-92"
                >
                  <BookMarked className="h-4 w-4" aria-hidden="true" />
                  <span>Hata Defterini Aç</span>
                </m.button>
                <button
                  type="button"
                  data-testid="grammar-lab-diagnostic-btn"
                  onClick={() => handleOpen("diagnostic")}
                  className="glass-control inline-flex min-h-[50px] items-center gap-2 rounded-2xl px-4 text-[13.5px] font-medium whitespace-nowrap text-foreground"
                >
                  <Compass className="h-4 w-4" aria-hidden="true" />
                  <span>Tarama Yap</span>
                </button>
              </>
            ) : (
              <m.button
                type="button"
                whileTap={{ scale: 0.97 }}
                transition={SPRING_BUTTON}
                data-testid="grammar-lab-hero-cta"
                onClick={() => handleOpen("diagnostic")}
                className="inline-flex min-h-[50px] items-center gap-2.5 rounded-2xl bg-primary px-6 text-[14.5px] font-semibold whitespace-nowrap text-primary-foreground shadow-xs transition-opacity hover:opacity-92"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>Taramayı Başlat</span>
              </m.button>
            )}
          </div>
        </div>
      </div>

      {/* Clean Architectural Sub-View Switcher: 6 Aktif Yöntem vs 24 Odak Konu */}
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Atölye görünümü"
          className="grid w-full grid-cols-2 gap-1.5 rounded-2xl border border-border/80 bg-card/60 p-1.5 sm:inline-flex sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={studioSection === "methods"}
            data-testid="studio-view-methods"
            onClick={() => {
              triggerHaptic("tap", hapticsEnabled);
              setStudioSection("methods");
            }}
            className={cn(
              "inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-4 text-[13.5px] font-semibold whitespace-nowrap transition-colors sm:px-5",
              studioSection === "methods"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <span>Aktif Yöntemler</span>
            <span className="font-mono text-[11.5px] opacity-80 tabular-nums">
              {GRAMMAR_LAB_METHODS.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={studioSection === "topics"}
            data-testid="studio-view-topics"
            onClick={() => {
              triggerHaptic("tap", hapticsEnabled);
              setStudioSection("topics");
            }}
            className={cn(
              "inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-4 text-[13.5px] font-semibold whitespace-nowrap transition-colors sm:px-5",
              studioSection === "topics"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <span>Konu Atölyeleri</span>
            <span className="font-mono text-[11.5px] opacity-80 tabular-nums">
              {GRAMMAR_TOPIC_LABS.length}
            </span>
          </button>
        </div>

        {/* Clean CEFR Level Filter Strip */}
        <div
          role="group"
          aria-label="Atölye seviye filtresi"
          className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5"
        >
          {(["ALL", ...GRAMMAR_LEVEL_IDS] as const).map((lvl) => {
            const active = selectedLevel === lvl;
            return (
              <button
                key={lvl}
                type="button"
                data-testid={`grammar-lab-level-${lvl}`}
                aria-pressed={active}
                onClick={() => {
                  triggerHaptic("tap", hapticsEnabled);
                  onChangeLevel(lvl);
                }}
                className={cn(
                  "min-h-[38px] shrink-0 rounded-xl border px-3 font-mono text-[12px] font-semibold whitespace-nowrap transition-colors",
                  active
                    ? "border-teal-600/50 bg-primary text-primary-foreground dark:border-teal-400/50"
                    : "border-border bg-card text-muted-foreground hover:border-foreground/25 hover:text-foreground"
                )}
              >
                {lvl === "ALL" ? "Tümü" : lvl}
              </button>
            );
          })}
        </div>
      </div>

      {/* VIEW A: 6 LARGE ARCHITECTURAL CORE METHODS */}
      {studioSection === "methods" ? (
        <section
          aria-label="6 temel aktif çalışma yöntemi"
          className="space-y-4"
        >
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <div>
              <h2 className="text-[20px] font-semibold tracking-[-0.025em] text-foreground sm:text-[22px]">
                6 Temel Çalışma Yöntemi
              </h2>
              <p className="mt-0.5 text-[14px] text-muted-foreground">
                Kuralı ezberlemek yerine farklı bir beyin kasıyla çalıştır — bir
                yöntem seçip başla.
              </p>
            </div>
            <span className="shrink-0 font-mono text-[12px] text-muted-foreground tabular-nums">
              {stats.totalCompleted}/{stats.totalItems} tamamlandı
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {GRAMMAR_LAB_METHODS.map((method) => {
              const Icon = METHOD_ICONS[method.id];
              const isSrs = method.id === "srs-notebook";
              const totalForFilter = getLabMethodTotalCount(
                method.id,
                isSrs ? "ALL" : selectedLevel
              );
              const doneCount = stats.completedByMethod[method.id] ?? 0;
              const totalAll = stats.totalByMethod[method.id] ?? totalForFilter;
              const pct = isSrs
                ? stats.activeSrsCount > 0
                  ? Math.round(
                      (stats.masteredSrsCount / stats.activeSrsCount) * 100
                    )
                  : 0
                : totalAll > 0
                  ? Math.round((doneCount / totalAll) * 100)
                  : 0;

              const rightMeta = isSrs
                ? stats.dueSrsCount > 0
                  ? `${stats.dueSrsCount} tekrar hazır`
                  : stats.activeSrsCount > 0
                    ? `${stats.activeSrsCount} kayıt`
                    : "Henüz boş"
                : selectedLevel === "ALL"
                  ? `${doneCount}/${totalAll}`
                  : `${totalForFilter} alıştırma`;

              return (
                <m.button
                  key={method.id}
                  type="button"
                  whileHover={{
                    y: -2,
                    transition: { duration: 0.16, ease: EASE_OUT_EXPO },
                  }}
                  whileTap={{ scale: 0.985, transition: SPRING_BUTTON }}
                  data-testid={`grammar-lab-method-${method.id}`}
                  onClick={() => handleOpen(method.id)}
                  className={cn(
                    "glass-card group flex flex-col justify-between gap-5 rounded-3xl p-6 text-left transition-colors duration-200 hover:border-teal-600/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring touch-manipulation dark:hover:border-teal-400/35",
                    isSrs &&
                      stats.dueSrsCount > 0 &&
                      "border-teal-600/35 dark:border-teal-400/35"
                  )}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-secondary text-foreground/85 transition-colors duration-200 group-hover:bg-teal-600/14 group-hover:text-teal-700 dark:group-hover:bg-teal-400/16 dark:group-hover:text-teal-300">
                          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                        </span>
                        <span className="font-mono text-[12px] font-semibold text-teal-700 tabular-nums dark:text-teal-300">
                          {String(method.order).padStart(2, "0")}
                        </span>
                      </div>

                      <span
                        className={cn(
                          "font-mono text-[12px] tabular-nums",
                          isSrs && stats.dueSrsCount > 0
                            ? "font-semibold text-teal-700 dark:text-teal-300"
                            : "text-muted-foreground"
                        )}
                      >
                        {rightMeta}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="text-[18px] leading-snug font-semibold tracking-[-0.02em] text-balance text-foreground">
                        {method.title}
                      </h3>
                      <p className="text-[13.5px] leading-relaxed text-muted-foreground">
                        {method.promise}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 border-t border-border/60 pt-4">
                    <div className="h-[3px] w-full overflow-hidden rounded-full bg-foreground/[0.08]">
                      {pct > 0 ? (
                        <div
                          className="h-full rounded-full bg-teal-600 transition-[width] duration-300 dark:bg-teal-400"
                          style={{ width: `${Math.max(8, pct)}%` }}
                        />
                      ) : null}
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[13.5px] font-semibold text-foreground/85 group-hover:text-teal-700 dark:group-hover:text-teal-300">
                      <span>
                        {isSrs
                          ? stats.dueSrsCount > 0
                            ? "Tekrarı başlat"
                            : "Defteri aç"
                          : doneCount > 0
                            ? "Devam et"
                            : "Başla"}
                      </span>
                      <ArrowRight
                        className="h-4 w-4 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-teal-700 dark:group-hover:text-teal-300"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </m.button>
              );
            })}
          </div>
        </section>
      ) : (
        /* VIEW B: 24 TOPIC LABS CLEANLY GROUPED BY GRAMMAR CATEGORY */
        <section
          aria-label="Odak gramer konu atölyeleri"
          data-testid="grammar-topic-labs-section"
          className="space-y-6"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <h2 className="text-[20px] font-semibold tracking-[-0.025em] text-foreground sm:text-[22px]">
                  Odak Konu Atölyeleri
                </h2>
                <span className="font-mono text-[12px] text-muted-foreground tabular-nums">
                  {stats.completedTopicsCount}/{stats.totalTopicsCount} tamamlandı
                </span>
              </div>
              <p className="text-[14px] text-muted-foreground">
                Her konu atölyesinde 6 sesli örnek ve 5 hedefli karar sorusu
                bulunur.
              </p>
            </div>

            <div className="relative w-full sm:w-[300px]">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 z-10 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="text"
                role="searchbox"
                value={topicQuery}
                onChange={(e) => setTopicQuery(e.target.value)}
                data-testid="grammar-topic-search-input"
                aria-label="Konu atölyesi ara"
                placeholder="Konu ara (edat, if, gerund, devrik)…"
                className="glass-control min-h-[46px] w-full rounded-2xl pr-10 pl-10 text-[14px] text-foreground placeholder:text-muted-foreground/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              />
              {topicQuery ? (
                <button
                  type="button"
                  onClick={() => setTopicQuery("")}
                  aria-label="Konu aramasını temizle"
                  className="absolute top-1/2 right-1.5 z-10 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>

          {groupedTopics.length === 0 ? (
            <div className="glass-card rounded-3xl p-8 text-center">
              <p className="text-[15px] font-medium text-foreground">
                “{topicQuery}” ile eşleşen bir konu atölyesi bulunamadı.
              </p>
              <button
                type="button"
                onClick={() => {
                  setTopicQuery("");
                  onChangeLevel("ALL");
                }}
                className="glass-control mt-4 inline-flex min-h-[44px] items-center rounded-xl px-5 text-[13.5px] font-medium text-foreground"
              >
                Filtreleri temizle
              </button>
            </div>
          ) : (
            <div className="space-y-8">
              {groupedTopics.map((group) => (
                <div key={group.category} className="space-y-3.5">
                  <div className="flex flex-col gap-0.5 border-b border-border/60 pb-2.5 sm:flex-row sm:items-baseline sm:justify-between">
                    <h3 className="text-[16.5px] font-semibold tracking-[-0.018em] text-foreground">
                      {group.label}
                    </h3>
                    <span className="font-mono text-[12px] text-muted-foreground tabular-nums">
                      {group.topics.length} odak konu
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {group.topics.map((lab) => {
                      const solved = getTopicLabSolvedCount(lab, snapshot);
                      const total = lab.drills.length;
                      const isDone = total > 0 && solved >= total;
                      const pct =
                        total > 0 ? Math.round((solved / total) * 100) : 0;

                      return (
                        <m.button
                          key={lab.id}
                          type="button"
                          whileHover={{
                            y: -2,
                            transition: { duration: 0.16, ease: EASE_OUT_EXPO },
                          }}
                          whileTap={{ scale: 0.985, transition: SPRING_BUTTON }}
                          data-testid={`grammar-topic-card-${lab.id}`}
                          onClick={() => handleOpen(`topic:${lab.id}`)}
                          className="glass-card group flex flex-col justify-between gap-4 rounded-3xl p-5 text-left transition-colors duration-200 hover:border-teal-600/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring touch-manipulation sm:p-6 dark:hover:border-teal-400/35"
                        >
                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-2.5">
                              <div className="flex items-center gap-2">
                                <span
                                  aria-hidden="true"
                                  className={cn(
                                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-mono text-[11.5px] font-semibold tabular-nums transition-colors",
                                    isDone
                                      ? "bg-teal-600/15 text-teal-700 dark:bg-teal-400/15 dark:text-teal-300"
                                      : "bg-secondary text-foreground/85 group-hover:bg-primary group-hover:text-primary-foreground"
                                  )}
                                >
                                  {isDone ? (
                                    <Check className="h-4 w-4" />
                                  ) : (
                                    String(lab.order).padStart(2, "0")
                                  )}
                                </span>
                                <span className="font-mono text-[12px] font-semibold text-teal-700 dark:text-teal-300">
                                  {lab.levelRange}
                                </span>
                              </div>

                              <span
                                className={cn(
                                  "font-mono text-[11.5px] tabular-nums",
                                  isDone
                                    ? "font-semibold text-teal-700 dark:text-teal-300"
                                    : "text-muted-foreground"
                                )}
                              >
                                {solved}/{total} · {lab.examples.length} örnek
                              </span>
                            </div>

                            <div className="space-y-1">
                              <h4 className="text-[16.5px] leading-snug font-semibold tracking-[-0.018em] text-foreground">
                                {lab.title}
                              </h4>
                              <p className="line-clamp-2 text-[13.5px] leading-relaxed text-muted-foreground">
                                {lab.subtitle}
                              </p>
                            </div>
                          </div>

                          <div className="space-y-2.5 border-t border-border/60 pt-3.5">
                            <div className="h-[3px] w-full overflow-hidden rounded-full bg-foreground/[0.08]">
                              {pct > 0 ? (
                                <div
                                  className="h-full rounded-full bg-teal-600 transition-[width] duration-300 dark:bg-teal-400"
                                  style={{ width: `${Math.max(12, pct)}%` }}
                                />
                              ) : null}
                            </div>

                            <div className="flex items-center justify-between gap-2 text-[13px] font-semibold text-foreground/85 group-hover:text-teal-700 dark:group-hover:text-teal-300">
                              <span>
                                {isDone
                                  ? "Tekrar et"
                                  : solved > 0
                                    ? "Devam et"
                                    : "Atölyeye gir"}
                              </span>
                              <ArrowRight
                                className="h-4 w-4 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-teal-700 dark:group-hover:text-teal-300"
                                aria-hidden="true"
                              />
                            </div>
                          </div>
                        </m.button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Personal Weakness Breakdown Strip (visible once any mistake is logged) */}
      {weakCategories.length > 0 ? (
        <section
          aria-label="Kişisel zayıf nokta özeti"
          data-testid="grammar-lab-weakness-summary"
          className="glass-card rounded-3xl p-6"
        >
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <h3 className="text-[17px] font-semibold tracking-[-0.018em] text-foreground">
                Kişisel Zayıf Nokta Profili
              </h3>
              <p className="mt-0.5 text-[13.5px] text-muted-foreground">
                En çok hata yaptığın gramer kategorileri otomatik olarak izlenir.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleOpen("srs-notebook")}
              className="shrink-0 text-[13.5px] font-semibold whitespace-nowrap text-teal-700 hover:underline dark:text-teal-300"
            >
              Defteri aç →
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {weakCategories.slice(0, 4).map((cat) => {
              const barPct = Math.max(
                14,
                Math.round(
                  (cat.mistakeCount / Math.max(1, maxCategoryMistakes)) * 100
                )
              );
              return (
                <div key={cat.category} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-[13.5px]">
                    <span className="truncate font-medium text-foreground">
                      {cat.label}
                    </span>
                    <span className="shrink-0 font-mono text-[12px] text-muted-foreground tabular-nums">
                      {cat.mistakeCount} hata · {cat.activeSrsCount} tekrar
                    </span>
                  </div>
                  <div className="h-[3.5px] w-full overflow-hidden rounded-full bg-foreground/[0.08]">
                    <div
                      className="h-full rounded-full bg-rose-500/80 dark:bg-rose-400/80"
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
});
