"use client";

import { memo, useMemo, useState } from "react";
import { m } from "motion/react";
import {
  Blocks,
  BookMarked,
  Check,
  ChevronRight,
  Compass,
  Ear,
  Play,
  RefreshCw,
  Scale,
  Search,
  Split,
  X,
} from "lucide-react";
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
import { SPRING_BUTTON } from "@/lib/ingilizce/motion-presets";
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
  const [topicQuery, setTopicQuery] = useState("");
  const now = Date.now();

  const stats = useMemo(
    () => computeLabOverallStats(snapshot, now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [snapshot]
  );

  const weakCategories = useMemo(
    () =>
      computeWeakCategoryBreakdown(snapshot, now).filter(
        (c) => c.mistakeCount > 0 || c.activeSrsCount > 0
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [snapshot]
  );

  const activeSrsEntries = useMemo(
    () => getAllActiveSrsEntries(snapshot),
    [snapshot]
  );

  const filteredTopics = useMemo(
    () => searchTopicLabs(topicQuery, selectedLevel),
    [topicQuery, selectedLevel]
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
      className="mx-auto w-full max-w-[560px] space-y-6 lg:max-w-[1040px]"
    >
      {/* Top Focal Anchor Card: Due SRS OR Active Notebook OR 6-Question Diagnostic */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1">
            {stats.dueSrsCount > 0 ? (
              <>
                <div className="font-mono text-[11.5px] font-medium text-teal-700 tabular-nums dark:text-teal-300">
                  Aralıklı Tekrar · {stats.dueSrsCount} yapı bugün hazır
                </div>
                <h2 className="text-[18px] leading-snug font-semibold tracking-[-0.02em] text-foreground">
                  Zayıf yapılarını yeni cümlelerle pekiştir
                </h2>
                <p className="text-[13px] leading-relaxed text-muted-foreground">
                  Hata defterindeki yapılar ezberi kırmak için her tekrarda
                  farklı bir cümleyle sorulur.
                </p>
              </>
            ) : stats.activeSrsCount > 0 ? (
              <>
                <div className="font-mono text-[11.5px] text-muted-foreground tabular-nums">
                  Kişisel Hata Defteri · {stats.activeSrsCount} aktif yapı ·
                  sıradaki tekrar {nextUpcomingLabel}
                </div>
                <h2 className="text-[18px] leading-snug font-semibold tracking-[-0.02em] text-foreground">
                  Tekrar takvimin güncel — istersen erken pekiştir
                </h2>
                <p className="text-[13px] leading-relaxed text-muted-foreground">
                  1g · 3g · 7g · 14g aralıklı tekrar döngüsüyle zayıf noktaların
                  otomatikleşir.
                </p>
              </>
            ) : (
              <>
                <div className="font-mono text-[11.5px] text-muted-foreground tabular-nums">
                  60 saniyelik tanı · 6 farklı gramer kategorisi
                </div>
                <h2 className="text-[18px] leading-snug font-semibold tracking-[-0.02em] text-foreground">
                  Kişisel zayıf nokta haritanı çıkar
                </h2>
                <p className="text-[13px] leading-relaxed text-muted-foreground">
                  6 kısa soruyla zamanlar, edatlar, article ve kiplerdeki kör
                  noktalarını bul; hata defterin otomatik oluşsun.
                </p>
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {stats.dueSrsCount > 0 ? (
              <m.button
                type="button"
                whileTap={{ scale: 0.97 }}
                transition={SPRING_BUTTON}
                data-testid="grammar-lab-hero-cta"
                onClick={() => handleOpen("srs-notebook")}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-4 text-[13.5px] font-semibold whitespace-nowrap text-primary-foreground transition-opacity hover:opacity-92"
              >
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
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
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-4 text-[13.5px] font-semibold whitespace-nowrap text-primary-foreground transition-opacity hover:opacity-92"
                >
                  <BookMarked className="h-4 w-4" aria-hidden="true" />
                  <span>Defteri Aç</span>
                </m.button>
                <button
                  type="button"
                  data-testid="grammar-lab-diagnostic-btn"
                  onClick={() => handleOpen("diagnostic")}
                  className="glass-control inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 text-[13px] font-medium whitespace-nowrap text-foreground"
                >
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Tarama</span>
                </button>
              </>
            ) : (
              <m.button
                type="button"
                whileTap={{ scale: 0.97 }}
                transition={SPRING_BUTTON}
                data-testid="grammar-lab-hero-cta"
                onClick={() => handleOpen("diagnostic")}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-4 text-[13.5px] font-semibold whitespace-nowrap text-primary-foreground transition-opacity hover:opacity-92"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>Taramayı Başlat</span>
              </m.button>
            )}
          </div>
        </div>
      </div>

      {/* Level Filter Strip + Unboxed Studio Summary */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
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
                  "min-h-[38px] shrink-0 rounded-xl border px-2.5 font-mono text-xs font-medium whitespace-nowrap transition-colors sm:px-3",
                  active
                    ? "border-foreground bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                )}
              >
                {lvl === "ALL" ? (
                  <>
                    <span className="sm:hidden">Tümü</span>
                    <span className="hidden sm:inline">Tümü (A1–C2)</span>
                  </>
                ) : (
                  lvl
                )}
              </button>
            );
          })}
        </div>

        <div className="shrink-0 px-1 font-mono text-[11.5px] text-muted-foreground tabular-nums">
          {stats.totalCompleted}/{stats.totalItems} çalışma ·{" "}
          {GRAMMAR_LAB_METHODS.length + GRAMMAR_TOPIC_LABS.length} atölye
        </div>
      </div>

      {/* Section 1: 6 Core Active Grammar Methods */}
      <section aria-label="Temel aktif çalışma yöntemleri" className="space-y-3">
        <div className="flex items-baseline justify-between gap-3 px-0.5">
          <div>
            <h2 className="text-[15.5px] font-semibold tracking-[-0.015em] text-foreground">
              6 Temel Aktif Yöntem
            </h2>
            <p className="mt-0.5 text-[12.5px] text-muted-foreground">
              Ezber yerine anlam farkı, minimal çiftler, dönüştürme, üretim,
              kulak refleksi ve aralıklı tekrar.
            </p>
          </div>
          <span className="hidden shrink-0 font-mono text-[11.5px] text-muted-foreground tabular-nums sm:inline">
            6 çekirdek yöntem
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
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
                whileTap={{ scale: 0.99 }}
                transition={SPRING_BUTTON}
                data-testid={`grammar-lab-method-${method.id}`}
                onClick={() => handleOpen(method.id)}
                className="glass-card group flex flex-col justify-between gap-4 rounded-2xl p-4 text-left transition-colors hover:border-foreground/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:p-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-foreground/85 transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-[11.5px] font-medium text-muted-foreground tabular-nums">
                        {String(method.order).padStart(2, "0")}
                      </span>
                    </div>

                    <span
                      className={cn(
                        "font-mono text-[11.5px] tabular-nums",
                        isSrs && stats.dueSrsCount > 0
                          ? "font-semibold text-teal-700 dark:text-teal-300"
                          : "text-muted-foreground"
                      )}
                    >
                      {rightMeta}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-[16px] leading-snug font-semibold tracking-[-0.015em] text-foreground">
                      {method.title}
                    </h3>
                    <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                      {method.promise}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <div className="h-[2.5px] flex-1 overflow-hidden rounded-full bg-foreground/[0.08]">
                    {pct > 0 ? (
                      <div
                        className="h-full rounded-full bg-teal-600 transition-[width] duration-300 dark:bg-teal-400"
                        style={{ width: `${Math.max(8, pct)}%` }}
                      />
                    ) : null}
                  </div>

                  <span className="inline-flex shrink-0 items-center gap-1 text-[12.5px] font-medium whitespace-nowrap text-foreground/85 group-hover:text-foreground">
                    <span>
                      {isSrs
                        ? stats.dueSrsCount > 0
                          ? "Tekrar et"
                          : "Defteri aç"
                        : doneCount > 0
                          ? "Devam et"
                          : "Başla"}
                    </span>
                    <ChevronRight
                      className="h-3.5 w-3.5 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </m.button>
            );
          })}
        </div>
      </section>

      {/* Section 2: 24 Specialized Grammar Topic Labs */}
      <section
        aria-label="Odak gramer konu atölyeleri"
        data-testid="grammar-topic-labs-section"
        className="space-y-3.5 pt-1"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="px-0.5">
            <div className="flex items-center gap-2">
              <h2 className="text-[15.5px] font-semibold tracking-[-0.015em] text-foreground">
                24 Odak Konu Atölyesi
              </h2>
              <span className="font-mono text-[11.5px] text-muted-foreground tabular-nums">
                {stats.completedTopicsCount}/{stats.totalTopicsCount} tamamlandı
              </span>
            </div>
            <p className="mt-0.5 text-[12.5px] text-muted-foreground">
              Her konuda 6 sesli hazır örnek + 5 hedefli karar alıştırması (
              {stats.totalTopicDrills} alıştırma · 144 örnek).
            </p>
          </div>

          <div className="relative w-full sm:w-[290px]">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 z-10 h-4 w-4 -translate-y-1/2 text-muted-foreground"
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
              className="glass-control min-h-[42px] w-full rounded-xl pr-9 pl-9 text-[13.5px] text-foreground placeholder:text-muted-foreground/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
            {topicQuery ? (
              <button
                type="button"
                onClick={() => setTopicQuery("")}
                aria-label="Konu aramasını temizle"
                className="absolute top-1/2 right-1 z-10 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>

        {filteredTopics.length === 0 ? (
          <div className="glass-card rounded-2xl p-6 text-center">
            <p className="text-[13.5px] font-medium text-foreground">
              “{topicQuery}” ile eşleşen bir konu atölyesi bulunamadı.
            </p>
            <button
              type="button"
              onClick={() => {
                setTopicQuery("");
                onChangeLevel("ALL");
              }}
              className="glass-control mt-3 inline-flex min-h-[40px] items-center rounded-xl px-4 text-[12.5px] font-medium text-foreground"
            >
              Filtreleri temizle
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredTopics.map((lab) => {
              const solved = getTopicLabSolvedCount(lab, snapshot);
              const total = lab.drills.length;
              const isDone = total > 0 && solved >= total;
              const pct = total > 0 ? Math.round((solved / total) * 100) : 0;

              return (
                <m.button
                  key={lab.id}
                  type="button"
                  whileTap={{ scale: 0.99 }}
                  transition={SPRING_BUTTON}
                  data-testid={`grammar-topic-card-${lab.id}`}
                  onClick={() => handleOpen(`topic:${lab.id}`)}
                  className="glass-card group flex flex-col justify-between gap-3 rounded-2xl p-4 text-left transition-colors hover:border-foreground/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-semibold tabular-nums transition-colors",
                            isDone
                              ? "bg-teal-600/15 text-teal-700 dark:bg-teal-400/15 dark:text-teal-300"
                              : "bg-secondary text-foreground/85 group-hover:bg-primary group-hover:text-primary-foreground"
                          )}
                        >
                          {isDone ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            String(lab.order).padStart(2, "0")
                          )}
                        </span>
                        <span className="font-mono text-[11px] font-medium text-muted-foreground">
                          {lab.levelRange}
                        </span>
                      </div>

                      <span
                        className={cn(
                          "font-mono text-[11px] tabular-nums",
                          isDone
                            ? "font-semibold text-teal-700 dark:text-teal-300"
                            : "text-muted-foreground"
                        )}
                      >
                        {solved}/{total} · {lab.examples.length} örnek
                      </span>
                    </div>

                    <div>
                      <h3 className="text-[15px] leading-snug font-semibold tracking-[-0.015em] text-foreground">
                        {lab.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-muted-foreground">
                        {lab.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-0.5">
                    <div className="h-[2.5px] flex-1 overflow-hidden rounded-full bg-foreground/[0.08]">
                      {pct > 0 ? (
                        <div
                          className="h-full rounded-full bg-teal-600 transition-[width] duration-300 dark:bg-teal-400"
                          style={{ width: `${Math.max(12, pct)}%` }}
                        />
                      ) : null}
                    </div>

                    <span className="inline-flex shrink-0 items-center gap-1 text-[12px] font-medium whitespace-nowrap text-foreground/80 group-hover:text-foreground">
                      <span>
                        {isDone
                          ? "Tekrar et"
                          : solved > 0
                            ? "Devam et"
                            : "Atölyeye gir"}
                      </span>
                      <ChevronRight
                        className="h-3.5 w-3.5 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </m.button>
              );
            })}
          </div>
        )}
      </section>

      {/* Personal Weakness Breakdown Strip (visible once any mistake is logged) */}
      {weakCategories.length > 0 ? (
        <section
          aria-label="Kişisel zayıf nokta özeti"
          data-testid="grammar-lab-weakness-summary"
          className="glass-card rounded-2xl p-4 sm:p-5"
        >
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <h3 className="text-[14.5px] font-semibold tracking-[-0.015em] text-foreground">
                Kişisel Zayıf Nokta Profili
              </h3>
              <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                En çok hata yaptığın gramer kategorileri otomatik olarak izlenir.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleOpen("srs-notebook")}
              className="shrink-0 text-[12.5px] font-medium whitespace-nowrap text-foreground/85 hover:text-foreground"
            >
              Tümünü gör →
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {weakCategories.slice(0, 4).map((cat) => {
              const barPct = Math.max(
                14,
                Math.round(
                  (cat.mistakeCount / Math.max(1, maxCategoryMistakes)) * 100
                )
              );
              return (
                <div key={cat.category} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
                    <span className="truncate font-medium text-foreground">
                      {cat.label}
                    </span>
                    <span className="shrink-0 font-mono text-[11.5px] text-muted-foreground tabular-nums">
                      {cat.mistakeCount} hata · {cat.activeSrsCount} SRS
                    </span>
                  </div>
                  <div className="h-[3px] w-full overflow-hidden rounded-full bg-foreground/[0.08]">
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
