import { normalizeSearchText } from "./lexicon-loader";
import { GRAMMAR_UNITS_A1 } from "./grammar-data-a1";
import { GRAMMAR_UNITS_A2 } from "./grammar-data-a2";
import { GRAMMAR_UNITS_B1 } from "./grammar-data-b1";
import { GRAMMAR_UNITS_B2 } from "./grammar-data-b2";
import { GRAMMAR_UNITS_C1 } from "./grammar-data-c1";
import { GRAMMAR_UNITS_C2 } from "./grammar-data-c2";
import { GRAMMAR_UNIT_EXPANSIONS } from "./grammar-unit-expansions";
import {
  GRAMMAR_LEVEL_IDS,
  type GrammarExercise,
  type GrammarLevelId,
  type GrammarLevelMeta,
  type GrammarLevelStats,
  type GrammarOverallStats,
  type GrammarStoreSnapshot,
  type GrammarUnit,
  type GrammarUnitProgress,
} from "./grammar-types";

export const GRAMMAR_LEVELS: Record<GrammarLevelId, GrammarLevelMeta> = {
  A1: {
    id: "A1",
    title: "Temel İskelet",
    subtitle: "Sıfırdan cümle kurma, to be, zamirler, a/an/the ve geniş zaman",
    goal: "Kendini tanıtma, günlük rutinleri ve temel yer–zaman ilişkilerini hatasız kurmak.",
  },
  A2: {
    id: "A2",
    title: "Zamanlar ve Günlük Akış",
    subtitle: "Şimdiki, geçmiş ve gelecek ayrımı, temel kipler ve karşılaştırmalar",
    goal: "Yaşanan olayları, planları, kuralları ve kıyaslamaları doğal biçimde anlatmak.",
  },
  B1: {
    id: "B1",
    title: "Türkçeden Farklı Köprüler",
    subtitle: "Present Perfect, koşullar, edilgen çatı, gerund/infinitive ve relative clauses",
    goal: "İngilizceye özgü zaman ve bağlam köprülerini Türkçe çeviri tuzağına düşmeden kullanmak.",
  },
  B2: {
    id: "B2",
    title: "Akıcılık ve Karmaşık Cümleler",
    subtitle: "Past Perfect, ileri gelecek, mixed conditionals, geçmiş çıkarımlar ve dolaylı aktarım",
    goal: "Pişmanlık, çıkarım, neden–sonuç ve çok katmanlı düşünceleri akıcı biçimde ifade etmek.",
  },
  C1: {
    id: "C1",
    title: "Vurgu, Ekonomi ve Profesyonel Dil",
    subtitle: "Negatif devrik yapılar, cleft cümleler, ortaç indirgemeleri, subjunctive ve hedging",
    goal: "İş ve akademik İngilizcede odak yönetimi, zarif kısaltmalar ve ölçülü ifade gücü kazanmak.",
  },
  C2: {
    id: "C2",
    title: "Ustalık ve Üslup Nüansları",
    subtitle: "Eksiltme, ileri söylem bağlaçları, nominalizasyon, ince kip nüansları ve devrik üslup",
    goal: "Ana dile yakın doğallıkta tekrardan arınmış, ritmik ve yüksek hassasiyetli İngilizce kurmak.",
  },
};

const RAW_GRAMMAR_UNITS: readonly GrammarUnit[] = [
  ...GRAMMAR_UNITS_A1,
  ...GRAMMAR_UNITS_A2,
  ...GRAMMAR_UNITS_B1,
  ...GRAMMAR_UNITS_B2,
  ...GRAMMAR_UNITS_C1,
  ...GRAMMAR_UNITS_C2,
];

export const GRAMMAR_UNITS: readonly GrammarUnit[] = RAW_GRAMMAR_UNITS.map(
  (unit) => {
    const extra = GRAMMAR_UNIT_EXPANSIONS[unit.id];
    if (!extra) return unit;
    return {
      ...unit,
      examples: [...unit.examples, ...extra.examples],
      minimalPairs: [...unit.minimalPairs, ...extra.minimalPairs],
    };
  }
);

const UNIT_BY_ID = new Map<string, GrammarUnit>(
  GRAMMAR_UNITS.map((u) => [u.id, u])
);

const EXERCISE_INDEX = new Map<
  string,
  { unit: GrammarUnit; exercise: GrammarExercise }
>();
for (const unit of GRAMMAR_UNITS) {
  for (const exercise of unit.exercises) {
    EXERCISE_INDEX.set(exercise.id, { unit, exercise });
  }
}

export function getGrammarUnitById(id: string | null | undefined): GrammarUnit | null {
  if (!id) return null;
  return UNIT_BY_ID.get(id) ?? null;
}

export function getGrammarUnitsByLevel(level: GrammarLevelId): GrammarUnit[] {
  return GRAMMAR_UNITS.filter((u) => u.level === level);
}

export function getAdjacentGrammarUnits(unitId: string): {
  prev: GrammarUnit | null;
  next: GrammarUnit | null;
} {
  const idx = GRAMMAR_UNITS.findIndex((u) => u.id === unitId);
  if (idx < 0) return { prev: null, next: null };
  return {
    prev: idx > 0 ? GRAMMAR_UNITS[idx - 1] : null,
    next: idx + 1 < GRAMMAR_UNITS.length ? GRAMMAR_UNITS[idx + 1] : null,
  };
}

export function getExerciseById(
  exerciseId: string
): { unit: GrammarUnit; exercise: GrammarExercise } | null {
  return EXERCISE_INDEX.get(exerciseId) ?? null;
}

/**
 * Bir ünite tüm alıştırmalarının en az %80'i (veya tamamı; 7 soruda 6+) doğru
 * çözüldüğünde veya tümü tamamlandığında "tamamlandı" sayılır.
 * Burada net ve dürüst kural: tüm alıştırmaların en az 1 kez doğru çözülmesi.
 */
export function isUnitCompleted(
  unit: GrammarUnit,
  progress?: GrammarUnitProgress
): boolean {
  if (!progress || unit.exercises.length === 0) return false;
  const solved = new Set(progress.solvedExerciseIds);
  for (const ex of unit.exercises) {
    if (!solved.has(ex.id)) return false;
  }
  return true;
}

export function getUnitSolvedCount(
  unit: GrammarUnit,
  progress?: GrammarUnitProgress
): number {
  if (!progress) return 0;
  const validIds = new Set(unit.exercises.map((e) => e.id));
  let count = 0;
  for (const id of progress.solvedExerciseIds) {
    if (validIds.has(id)) count += 1;
  }
  return count;
}

/**
 * Kullanıcının kaldığı yerden devam etmesi veya sıfırdan başlaması için en uygun üniteyi döndürür.
 */
export function getNextRecommendedUnit(
  snapshot: GrammarStoreSnapshot
): { unit: GrammarUnit; isResume: boolean } {
  // 1) Son çalışılan ünite henüz tamamlanmadıysa doğrudan oradan devam et
  if (snapshot.lastUnitId) {
    const last = getGrammarUnitById(snapshot.lastUnitId);
    if (last && !isUnitCompleted(last, snapshot.units[last.id])) {
      return { unit: last, isResume: true };
    }
  }

  // 2) Kısmen başlanmış ama tamamlanmamış ilk ünite
  const startedUnit = GRAMMAR_UNITS.find((unit) => {
    const p = snapshot.units[unit.id];
    if (!p) return false;
    return (
      (p.lessonRead || p.solvedExerciseIds.length > 0) &&
      !isUnitCompleted(unit, p)
    );
  });
  if (startedUnit) {
    return { unit: startedUnit, isResume: true };
  }

  // 3) Sıradaki ilk tamamlanmamış ünite
  const firstUnfinished = GRAMMAR_UNITS.find(
    (u) => !isUnitCompleted(u, snapshot.units[u.id])
  );
  const hasAnyProgress = Object.values(snapshot.units).some(
    (p) => p.lessonRead || p.solvedExerciseIds.length > 0
  );

  if (firstUnfinished) {
    return { unit: firstUnfinished, isResume: hasAnyProgress };
  }

  // 4) Tümü bittiyse son ünite veya ilk ünite
  return { unit: GRAMMAR_UNITS[0], isResume: hasAnyProgress };
}

export function computeGrammarStats(
  snapshot: GrammarStoreSnapshot
): GrammarOverallStats {
  const byLevel = {} as Record<GrammarLevelId, GrammarLevelStats>;
  let completedUnits = 0;
  let readUnits = 0;
  let totalExercises = 0;
  let solvedExercises = 0;
  let totalExamples = 0;
  let totalMinimalPairs = 0;
  let totalTraps = 0;
  let totalAttempts = 0;
  let totalCorrectAttempts = 0;

  for (const level of GRAMMAR_LEVEL_IDS) {
    const units = getGrammarUnitsByLevel(level);
    let levelCompleted = 0;
    let levelInProgress = 0;
    let levelTotalEx = 0;
    let levelSolvedEx = 0;

    for (const unit of units) {
      const prog = snapshot.units[unit.id];
      const solved = getUnitSolvedCount(unit, prog);
      const done = isUnitCompleted(unit, prog);

      if (done) {
        levelCompleted += 1;
        completedUnits += 1;
      } else if (prog && (prog.lessonRead || solved > 0)) {
        levelInProgress += 1;
      }

      if (prog?.lessonRead) {
        readUnits += 1;
      }

      levelTotalEx += unit.exercises.length;
      levelSolvedEx += solved;
      totalExercises += unit.exercises.length;
      solvedExercises += solved;
      totalExamples += unit.examples.length;
      totalMinimalPairs += unit.minimalPairs.length;
      totalTraps += unit.traps.length;

      if (prog) {
        totalAttempts += prog.attempts;
        totalCorrectAttempts += prog.correctAttempts;
      }
    }

    byLevel[level] = {
      level,
      totalUnits: units.length,
      completedUnits: levelCompleted,
      inProgressUnits: levelInProgress,
      totalExercises: levelTotalEx,
      solvedExercises: levelSolvedEx,
      pct:
        levelTotalEx > 0
          ? Math.round((levelSolvedEx / levelTotalEx) * 100)
          : 0,
    };
  }

  const mistakeCount = Object.keys(snapshot.mistakes).filter((exId) =>
    EXERCISE_INDEX.has(exId)
  ).length;

  return {
    totalUnits: GRAMMAR_UNITS.length,
    completedUnits,
    readUnits,
    totalExercises,
    solvedExercises,
    totalExamples,
    totalMinimalPairs,
    totalTraps,
    mistakeCount,
    accuracyPct:
      totalAttempts > 0
        ? Math.round((totalCorrectAttempts / totalAttempts) * 100)
        : null,
    overallPct:
      totalExercises > 0
        ? Math.round((solvedExercises / totalExercises) * 100)
        : 0,
    byLevel,
  };
}

export function searchGrammarCurriculum(
  query: string,
  levelFilter: GrammarLevelId | "ALL" = "ALL"
): GrammarUnit[] {
  const base =
    levelFilter === "ALL"
      ? [...GRAMMAR_UNITS]
      : GRAMMAR_UNITS.filter((u) => u.level === levelFilter);

  const normalized = normalizeSearchText(query);
  if (!normalized) return base;
  const tokens = normalized.split(" ").filter(Boolean);

  return base.filter((unit) => {
    const haystack = normalizeSearchText(
      [
        unit.id,
        unit.level,
        unit.title,
        unit.subtitle,
        unit.coreRule,
        unit.tags.join(" "),
        unit.examples.map((e) => `${e.en} ${e.tr}`).join(" "),
      ].join(" ")
    );
    return tokens.every((tok) => haystack.includes(tok));
  });
}

export interface GrammarMistakeQueueItem {
  unitId: string;
  unitTitle: string;
  unitLevel: GrammarLevelId;
  exercise: GrammarExercise;
  wrongCount: number;
  lastWrongAt: number;
}

export function buildMistakeReviewQueue(
  snapshot: GrammarStoreSnapshot
): GrammarMistakeQueueItem[] {
  const items: GrammarMistakeQueueItem[] = [];
  for (const entry of Object.values(snapshot.mistakes)) {
    const found = EXERCISE_INDEX.get(entry.exerciseId);
    if (!found) continue;
    items.push({
      unitId: found.unit.id,
      unitTitle: found.unit.title,
      unitLevel: found.unit.level,
      exercise: found.exercise,
      wrongCount: entry.wrongCount,
      lastWrongAt: entry.lastWrongAt,
    });
  }
  return items.sort(
    (a, b) => b.wrongCount - a.wrongCount || b.lastWrongAt - a.lastWrongAt
  );
}

/**
 * Cümle kurma (order) alıştırması için öbekleri deterministik biçimde karıştırır;
 * hiçbir zaman zaten doğru sırada gelmemesini garanti eder.
 */
export function deterministicShuffleChunks(
  chunks: readonly string[],
  seedKey: string
): { index: number; text: string }[] {
  const indexed = chunks.map((text, index) => ({ index, text }));
  if (indexed.length <= 1) return indexed;

  let hash = 2166136261;
  for (let i = 0; i < seedKey.length; i += 1) {
    hash ^= seedKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const out = [...indexed];
  for (let i = out.length - 1; i > 0; i -= 1) {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    const j = Math.abs(hash) % (i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }

  const stillInOrder = out.every((item, idx) => item.index === idx);
  if (stillInOrder && out.length >= 2) {
    const first = out[0];
    out[0] = out[out.length - 1];
    out[out.length - 1] = first;
  }

  return out;
}

function normalizeSentenceForCompare(input: string): string {
  return input
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\s+([.,!?;:])/g, "$1")
    .toLowerCase();
}

export type GrammarExerciseSubmission =
  | { type: "cloze"; selectedIndex: number }
  | { type: "contrast"; selectedIndex: number }
  | { type: "order"; selectedChunks: string[] }
  | { type: "error-fix"; selectedTokenIndex: number; selectedFixIndex: number };

export interface GrammarEvaluationResult {
  correct: boolean;
  correctSentence: string;
  explanation: string;
}

export function evaluateGrammarExercise(
  exercise: GrammarExercise,
  submission: GrammarExerciseSubmission
): GrammarEvaluationResult {
  if (exercise.type === "cloze" && submission.type === "cloze") {
    return {
      correct: submission.selectedIndex === exercise.answerIndex,
      correctSentence: exercise.fullSentence,
      explanation: exercise.explanation,
    };
  }

  if (exercise.type === "contrast" && submission.type === "contrast") {
    return {
      correct: submission.selectedIndex === exercise.answerIndex,
      correctSentence: exercise.options[exercise.answerIndex],
      explanation: exercise.explanation,
    };
  }

  if (exercise.type === "order" && submission.type === "order") {
    const built = submission.selectedChunks.join(" ");
    const correct =
      normalizeSentenceForCompare(built) ===
      normalizeSentenceForCompare(exercise.correctSentence);
    return {
      correct,
      correctSentence: exercise.correctSentence,
      explanation: exercise.explanation,
    };
  }

  if (exercise.type === "error-fix" && submission.type === "error-fix") {
    const correct =
      submission.selectedTokenIndex === exercise.errorIndex &&
      submission.selectedFixIndex === exercise.correctFixIndex;
    return {
      correct,
      correctSentence: exercise.correctSentence,
      explanation: exercise.explanation,
    };
  }

  return {
    correct: false,
    correctSentence:
      exercise.type === "cloze"
        ? exercise.fullSentence
        : exercise.type === "contrast"
          ? exercise.options[exercise.answerIndex]
          : exercise.correctSentence,
    explanation: exercise.explanation,
  };
}

/**
 * Müfredat bütünlüğünü (tüm seviyeler, tekil ID'ler, alıştırma cevap geçerliliği) doğrular.
 */
export function validateGrammarCurriculum(): string[] {
  const errors: string[] = [];
  const seenUnits = new Set<string>();
  const seenExercises = new Set<string>();

  for (const level of GRAMMAR_LEVEL_IDS) {
    const units = getGrammarUnitsByLevel(level);
    if (units.length < 5) {
      errors.push(`${level} seviyesinde en az 5 ünite olmalı (mevcut: ${units.length}).`);
    }
  }

  for (const unit of GRAMMAR_UNITS) {
    if (seenUnits.has(unit.id)) {
      errors.push(`Tekrarlanan ünite ID: ${unit.id}`);
    }
    seenUnits.add(unit.id);

    if (unit.examples.length < 10) {
      errors.push(`${unit.id} ünitesinde en az 10 örnek olmalı.`);
    }
    const seenExampleEn = new Set<string>();
    for (const ex of unit.examples) {
      const key = ex.en.trim().toLowerCase();
      if (seenExampleEn.has(key)) {
        errors.push(`${unit.id} ünitesinde tekrarlanan örnek: ${ex.en}`);
      }
      seenExampleEn.add(key);
      if (ex.highlight) {
        const lowerEn = ex.en.toLowerCase();
        const expandedIs = lowerEn.replace(/'s\b/g, " is");
        const expandedHas = lowerEn.replace(/'s\b/g, " has");
        const parts = ex.highlight
          .split("...")
          .map((p) => p.trim().toLowerCase())
          .filter(Boolean);
        const allPartsFound = parts.every(
          (part) =>
            lowerEn.includes(part) ||
            expandedIs.includes(part) ||
            expandedHas.includes(part)
        );
        if (!allPartsFound) {
          errors.push(
            `${unit.id} örneğinde highlight ("${ex.highlight}") cümlede bulunamadı: ${ex.en}`
          );
        }
      }
    }
    if (unit.minimalPairs.length < 3) {
      errors.push(`${unit.id} ünitesinde en az 3 minimal çift olmalı.`);
    }
    if (unit.traps.length < 2) {
      errors.push(`${unit.id} ünitesinde en az 2 Türkçe tuzağı olmalı.`);
    }
    if (unit.exercises.length < 7) {
      errors.push(`${unit.id} ünitesinde en az 7 alıştırma olmalı.`);
    }

    for (const ex of unit.exercises) {
      if (seenExercises.has(ex.id)) {
        errors.push(`Tekrarlanan alıştırma ID: ${ex.id}`);
      }
      seenExercises.add(ex.id);

      if (ex.type === "cloze") {
        if (!ex.sentence.includes("___")) {
          errors.push(`${ex.id}: cloze cümlesinde ___ boşluğu yok.`);
        }
        if (ex.answerIndex < 0 || ex.answerIndex >= ex.options.length) {
          errors.push(`${ex.id}: geçersiz answerIndex.`);
        }
      } else if (ex.type === "contrast") {
        if (ex.options.length !== 2) {
          errors.push(`${ex.id}: contrast tam 2 seçenek içermeli.`);
        }
        if (ex.answerIndex !== 0 && ex.answerIndex !== 1) {
          errors.push(`${ex.id}: geçersiz contrast answerIndex.`);
        }
      } else if (ex.type === "order") {
        const joined = normalizeSentenceForCompare(ex.chunks.join(" "));
        const expected = normalizeSentenceForCompare(ex.correctSentence);
        if (joined !== expected) {
          errors.push(
            `${ex.id}: order chunks ("${joined}") != correctSentence ("${expected}").`
          );
        }
      } else if (ex.type === "error-fix") {
        if (ex.errorIndex < 0 || ex.errorIndex >= ex.tokens.length) {
          errors.push(`${ex.id}: geçersiz errorIndex.`);
        }
        if (ex.correctFixIndex < 0 || ex.correctFixIndex >= ex.fixes.length) {
          errors.push(`${ex.id}: geçersiz correctFixIndex.`);
        }
      }
    }
  }

  return errors;
}
