import {
  computeGrammarStats,
  getGrammarUnitsByLevel,
  getNextRecommendedUnit,
  getUnitSolvedCount,
  GRAMMAR_LEVELS,
  isUnitCompleted,
} from "./grammar-curriculum";
import {
  countInteractiveLabsProgress,
  type InteractiveLabsProgressSnapshot,
} from "./grammar-interactive-storage";
import { XRAY_SENTENCES } from "./grammar-sentence-xray";
import { TURKLISH_CASES } from "./grammar-turklish-hunter";
import { VOICE_REFLEX_DRILLS } from "./grammar-voice-reflex";
import {
  computeLabOverallStats,
  GRAMMAR_ERROR_CATEGORIES,
  GRAMMAR_ERROR_CATEGORY_IDS,
  GRAMMAR_LAB_METHODS,
} from "./grammar-lab-srs";
import { GRAMMAR_TOPIC_LABS } from "./grammar-lab-topics";
import type {
  GrammarErrorCategory,
  GrammarLabSnapshot,
  GrammarTopicLab,
} from "./grammar-lab-types";
import {
  GRAMMAR_LEVEL_IDS,
  type GrammarLevelId,
  type GrammarStoreSnapshot,
} from "./grammar-types";

export type GrammarPillarId = "roadmap" | "studio" | "labs";

export interface GrammarPillarSummary {
  id: GrammarPillarId;
  index: string;
  title: string;
  mobileTitle: string;
  tagline: string;
  statusText: string;
  mobileStatusText: string;
  hasAttention?: boolean;
  progressRatio: number;
}

export interface GrammarLevelCardSummary {
  level: GrammarLevelId;
  title: string;
  goal: string;
  completedUnits: number;
  totalUnits: number;
  solvedExercises: number;
  totalExercises: number;
  pct: number;
  isRecommended: boolean;
  nextUnitId: string;
  nextUnitOrder: number;
  nextUnitTitle: string;
  previewTitles: readonly string[];
}

export interface GrammarTopicCategoryGroup {
  category: GrammarErrorCategory;
  label: string;
  shortLabel: string;
  description: string;
  topics: GrammarTopicLab[];
}

export function buildGrammarPillarSummaries(params: {
  grammarSnapshot: GrammarStoreSnapshot;
  labSnapshot: GrammarLabSnapshot;
  interactiveLabsSnapshot: InteractiveLabsProgressSnapshot;
}): readonly GrammarPillarSummary[] {
  const roadmapStats = computeGrammarStats(params.grammarSnapshot);
  const labStats = computeLabOverallStats(params.labSnapshot);
  const interactiveCounts = countInteractiveLabsProgress(
    params.interactiveLabsSnapshot
  );
  const interactiveDone =
    interactiveCounts.voiceReflex +
    interactiveCounts.xray +
    interactiveCounts.turklish;

  const studioStatus =
    labStats.dueSrsCount > 0
      ? `${labStats.dueSrsCount} tekrar hazır`
      : labStats.totalCompleted > 0
        ? `${labStats.totalCompleted}/${labStats.totalItems} tamamlandı`
        : `${GRAMMAR_LAB_METHODS.length} yöntem · ${GRAMMAR_TOPIC_LABS.length} konu`;

  const studioMobileStatus =
    labStats.dueSrsCount > 0
      ? `${labStats.dueSrsCount} tekrar`
      : labStats.totalCompleted > 0
        ? `${labStats.totalCompleted}/${labStats.totalItems}`
        : `${GRAMMAR_LAB_METHODS.length} yöntem`;

  const labsStatus =
    interactiveDone > 0
      ? `5 araç · ${interactiveDone} görev`
      : "5 canlı görsel araç";

  const labsMobileStatus =
    interactiveDone > 0 ? `${interactiveDone} görev` : "5 araç";

  return [
    {
      id: "roadmap",
      index: "01",
      title: "Dersler (A1–C2)",
      mobileTitle: "Dersler",
      tagline: "Sıfırdan C2’ye adım adım 30 ünite",
      statusText: `${roadmapStats.completedUnits}/${roadmapStats.totalUnits} ünite`,
      mobileStatusText: `${roadmapStats.completedUnits}/${roadmapStats.totalUnits} ünite`,
      progressRatio:
        roadmapStats.totalExercises > 0
          ? roadmapStats.solvedExercises / roadmapStats.totalExercises
          : 0,
    },
    {
      id: "studio",
      index: "02",
      title: "Pratik Atölyesi",
      mobileTitle: "Atölye",
      tagline: "Aktif alıştırmalar ve kişisel hata defteri",
      statusText: studioStatus,
      mobileStatusText: studioMobileStatus,
      hasAttention: labStats.dueSrsCount > 0,
      progressRatio:
        labStats.totalItems > 0
          ? labStats.totalCompleted / labStats.totalItems
          : 0,
    },
    {
      id: "labs",
      index: "03",
      title: "İnteraktif Araçlar",
      mobileTitle: "Araçlar",
      tagline: "Zaman çizelgesi, mutasyon, röntgen ve sesli refleks",
      statusText: labsStatus,
      mobileStatusText: labsMobileStatus,
      progressRatio:
        interactiveDone > 0
          ? Math.min(
              1,
              interactiveDone /
                (VOICE_REFLEX_DRILLS.length +
                  XRAY_SENTENCES.length +
                  TURKLISH_CASES.length)
            )
          : 0,
    },
  ];
}

export function buildCefrLevelCards(
  snapshot: GrammarStoreSnapshot
): readonly GrammarLevelCardSummary[] {
  const recommended = getNextRecommendedUnit(snapshot);
  const stats = computeGrammarStats(snapshot);

  return GRAMMAR_LEVEL_IDS.map((level) => {
    const meta = GRAMMAR_LEVELS[level];
    const units = getGrammarUnitsByLevel(level);
    const lStats = stats.byLevel[level];

    const firstIncomplete =
      units.find((u) => !isUnitCompleted(u, snapshot.units[u.id])) ?? units[0];

    const solvedExercises = units.reduce(
      (sum, u) => sum + getUnitSolvedCount(u, snapshot.units[u.id]),
      0
    );
    const totalExercises = units.reduce(
      (sum, u) => sum + u.exercises.length,
      0
    );
    const pct =
      totalExercises > 0
        ? Math.round((solvedExercises / totalExercises) * 100)
        : 0;

    return {
      level,
      title: meta.title,
      goal: meta.goal,
      completedUnits: lStats.completedUnits,
      totalUnits: lStats.totalUnits,
      solvedExercises,
      totalExercises,
      pct,
      isRecommended: recommended.unit.level === level,
      nextUnitId: firstIncomplete.id,
      nextUnitOrder: firstIncomplete.order,
      nextUnitTitle: firstIncomplete.title,
      previewTitles: units.slice(0, 3).map((u) => u.title),
    };
  });
}

export function groupTopicLabsByCategory(
  topics: readonly GrammarTopicLab[]
): readonly GrammarTopicCategoryGroup[] {
  const byCategory = new Map<GrammarErrorCategory, GrammarTopicLab[]>();
  for (const topic of topics) {
    const bucket = byCategory.get(topic.category);
    if (bucket) {
      bucket.push(topic);
    } else {
      byCategory.set(topic.category, [topic]);
    }
  }

  const groups: GrammarTopicCategoryGroup[] = [];
  for (const category of GRAMMAR_ERROR_CATEGORY_IDS) {
    const bucket = byCategory.get(category);
    if (!bucket || bucket.length === 0) continue;
    const meta = GRAMMAR_ERROR_CATEGORIES[category];
    groups.push({
      category,
      label: meta.label,
      shortLabel: meta.shortLabel,
      description: meta.description,
      topics: bucket,
    });
  }
  return groups;
}
