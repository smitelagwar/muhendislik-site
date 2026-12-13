import type { GrammarCorpusExample } from "./grammar-corpus";
import type {
  GrammarClozeExercise,
  GrammarExample,
  GrammarExercise,
  GrammarUnit,
} from "./grammar-types";

export type GrammarLessonViewMode = "guided" | "all";

export type GrammarGuidedStepId =
  | "logic"
  | "formula"
  | "examples"
  | "pairs"
  | "traps"
  | "check";

export interface GrammarGuidedStep {
  id: GrammarGuidedStepId;
  index: number;
  total: number;
  shortLabel: string;
  title: string;
  teacherPrompt: string;
  ctaLabel: string;
}

export interface GrammarGuidedLessonPlan {
  steps: GrammarGuidedStep[];
  /** Adım 1 (Mantık) altında tek vurucu örnek */
  logicExample: GrammarExample | null;
  /** Adım 2 (Yapı Formülü) altında kalıbı pekiştiren 2 örnek */
  formulaExamples: GrammarExample[];
  /** Adım 3 (Örnekler) varsayılan 3 odak örnek */
  coreExamples: GrammarExample[];
  /** Adım 3 "Daha fazla örnek" ile açılan ek örnekler */
  extraExamples: GrammarExample[];
  /** Adım 3 "Daha fazla örnek" içinde sözlükten canlı cümleler */
  corpusExamples: GrammarCorpusExample[];
  /** Adım 6 (Hızlı Kontrol) için 1 soruluk etkileşimli kontrol */
  warmupExercise: GrammarClozeExercise | GrammarExercise | null;
}

export function clampGuidedStepIndex(index: number, totalSteps: number): number {
  if (totalSteps <= 0) return 0;
  if (!Number.isFinite(index)) return 0;
  return Math.max(0, Math.min(totalSteps - 1, Math.trunc(index)));
}

/**
 * Bir gramer ünitesini bunaltıcı uzun bir sayfa yerine öğretmen rehberliğinde
 * 6 odak adımına (Mantık → Yapı → Örnekler → Fark → Tuzaklar → Hızlı Kontrol)
 * böler; hiçbir örneği kaybetmeden aşırı yüklemeyi engeller.
 */
export function buildGuidedLessonPlan(
  unit: GrammarUnit,
  corpusExamples: readonly GrammarCorpusExample[] = []
): GrammarGuidedLessonPlan {
  const examples = unit.examples;
  const logicExample = examples[0] ?? null;
  const formulaExamples = examples.slice(1, 3);
  const coreExamples = examples.slice(3, 6);
  const extraExamples = examples.slice(6);
  const limitedCorpus = corpusExamples.slice(0, 4);

  const warmupExercise =
    unit.exercises.find(
      (ex): ex is GrammarClozeExercise => ex.type === "cloze"
    ) ??
    unit.exercises[0] ??
    null;

  const rawSteps: Array<Omit<GrammarGuidedStep, "index" | "total">> = [
    {
      id: "logic",
      shortLabel: "Mantık",
      title: "Önce temel mantığı kavra",
      teacherPrompt:
        "Ezberlemeden önce bu yapının neden var olduğunu ve Türkçeden farkını 1 dakikada gör.",
      ctaLabel: "Anladım, yapıya geç",
    },
  ];

  if (unit.formulas.length > 0) {
    rawSteps.push({
      id: "formula",
      shortLabel: "Yapı",
      title: "Cümleyi sırayla kur",
      teacherPrompt:
        "Aşağıdaki biçimlere dokunarak cümlenin olumlu, olumsuz veya soru hâlinde nasıl değiştiğini incele.",
      ctaLabel: "Örneklere geç",
    });
  }

  if (coreExamples.length > 0 || extraExamples.length > 0) {
    rawSteps.push({
      id: "examples",
      shortLabel: "Örnekler",
      title: "Gerçek cümlelerde dinle",
      teacherPrompt:
        "Önce bu 3 temel örneği sesli dinle ve vurgulanan kısma dikkat et. İstersen alttan ek örnekleri de açabilirsin.",
      ctaLabel: "Anlam farkını gör",
    });
  }

  if (unit.minimalPairs.length > 0) {
    rawSteps.push({
      id: "pairs",
      shortLabel: "Fark",
      title: "İnce anlam farkını yakala",
      teacherPrompt:
        "İki cümleyi yan yana kıyasla. Küçük bir değişiklik anlamı nasıl tamamen dönüştürüyor, dinleyerek gör.",
      ctaLabel: "Tuzakları gör",
    });
  }

  if (unit.traps.length > 0) {
    rawSteps.push({
      id: "traps",
      shortLabel: "Tuzaklar",
      title: "Bu Türkçe tuzaklarına düşme",
      teacherPrompt:
        "Türkçe düşündüğümüz için en sık yapılan hatalar bunlar. Yanlışı tanı, doğrusunu dinleyip kulağına yerleştir.",
      ctaLabel: "Hızlı kontrole geç",
    });
  }

  if (warmupExercise) {
    rawSteps.push({
      id: "check",
      shortLabel: "Kontrol",
      title: "Hızlı pekiştirme",
      teacherPrompt:
        "Anlattıklarımız oturdu mu? Tek soruluk hızlı bir deneme yap, sonra tüm alıştırmalara geçelim.",
      ctaLabel: `Alıştırmalara geç (${unit.exercises.length})`,
    });
  }

  const total = rawSteps.length;
  const steps: GrammarGuidedStep[] = rawSteps.map((step, index) => ({
    ...step,
    index,
    total,
  }));

  return {
    steps,
    logicExample,
    formulaExamples,
    coreExamples,
    extraExamples,
    corpusExamples: limitedCorpus,
    warmupExercise,
  };
}
