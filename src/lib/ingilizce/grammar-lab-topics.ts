import { GRAMMAR_TOPIC_LAB_EXPANSIONS } from "./grammar-lab-topic-expansions";
import { GRAMMAR_TOPIC_LABS_PART_1 } from "./grammar-lab-topics-1";
import { GRAMMAR_TOPIC_LABS_PART_2 } from "./grammar-lab-topics-2";
import type { GrammarLabSnapshot, GrammarTopicLab } from "./grammar-lab-types";
import type { GrammarLevelId } from "./grammar-types";

const RAW_GRAMMAR_TOPIC_LABS: readonly GrammarTopicLab[] = [
  ...GRAMMAR_TOPIC_LABS_PART_1,
  ...GRAMMAR_TOPIC_LABS_PART_2,
];

export const GRAMMAR_TOPIC_LABS: readonly GrammarTopicLab[] =
  RAW_GRAMMAR_TOPIC_LABS.map((lab) => {
    const extra = GRAMMAR_TOPIC_LAB_EXPANSIONS[lab.id];
    if (!extra) return lab;
    return {
      ...lab,
      examples: [...lab.examples, ...extra.examples],
      drills: [...lab.drills, ...extra.drills],
    };
  });

export const GRAMMAR_TOPIC_LAB_BY_ID: Record<string, GrammarTopicLab> =
  Object.fromEntries(GRAMMAR_TOPIC_LABS.map((lab) => [lab.id, lab]));

export function getTopicLabById(id: string): GrammarTopicLab | null {
  return GRAMMAR_TOPIC_LAB_BY_ID[id] ?? null;
}

const TURKISH_LOWER_MAP: Record<string, string> = {
  İ: "i",
  I: "ı",
  Ş: "ş",
  Ğ: "ğ",
  Ü: "ü",
  Ö: "ö",
  Ç: "ç",
};

function normalizeTrSearch(input: string): string {
  return input
    .replace(/[İIŞĞÜÖÇ]/g, (ch) => TURKISH_LOWER_MAP[ch] ?? ch)
    .toLowerCase()
    .trim();
}

export function searchTopicLabs(
  query: string,
  level: GrammarLevelId | "ALL" = "ALL"
): GrammarTopicLab[] {
  const q = normalizeTrSearch(query);
  return GRAMMAR_TOPIC_LABS.filter((lab) => {
    const levelMatch =
      level === "ALL" ||
      lab.primaryLevel === level ||
      lab.levelRange.includes(level) ||
      lab.drills.some((d) => d.level === level);
    if (!levelMatch) return false;
    if (!q) return true;

    const haystack = normalizeTrSearch(
      [
        lab.title,
        lab.subtitle,
        lab.coreInsightTr,
        lab.levelRange,
        ...lab.examples.map((ex) => `${ex.en} ${ex.tr} ${ex.contextTr}`),
      ].join(" ")
    );
    return haystack.includes(q);
  });
}

export function getTopicLabSolvedCount(
  lab: GrammarTopicLab,
  snapshot: GrammarLabSnapshot
): number {
  const done = snapshot.completedTopicDrillIds[lab.id] ?? [];
  const validIds = new Set(lab.drills.map((d) => d.id));
  return done.filter((id) => validIds.has(id)).length;
}
