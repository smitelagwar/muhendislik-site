import {
  MEANING_FIRST_EXAMPLES,
  type MeaningFirstExampleSet,
} from "./grammar-lab-examples-meaning";
import {
  MINIMAL_PAIR_EXAMPLES_CORE,
  type MinimalPairExampleSet,
} from "./grammar-lab-examples-pairs";
import { MINIMAL_PAIR_EXAMPLES_ADV } from "./grammar-lab-examples-pairs-adv";

export type { MeaningFirstExampleSet, MinimalPairExampleSet };

export const ALL_MINIMAL_PAIR_EXAMPLES: Record<string, MinimalPairExampleSet> = {
  ...MINIMAL_PAIR_EXAMPLES_CORE,
  ...MINIMAL_PAIR_EXAMPLES_ADV,
};

export const ALL_MEANING_FIRST_EXAMPLES: Record<string, MeaningFirstExampleSet> =
  MEANING_FIRST_EXAMPLES;

export function getMinimalPairExamples(
  id: string
): MinimalPairExampleSet | null {
  return ALL_MINIMAL_PAIR_EXAMPLES[id] ?? null;
}

export function getMeaningFirstExamples(
  id: string
): MeaningFirstExampleSet | null {
  return ALL_MEANING_FIRST_EXAMPLES[id] ?? null;
}
