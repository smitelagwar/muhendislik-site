import { DIALOGUE_SCENARIOS_A1_A2 } from "./dialogue-data-a1-a2";
import { DIALOGUE_SCENARIOS_B1_B2 } from "./dialogue-data-b1-b2";
import { DIALOGUE_SCENARIOS_C1_C2 } from "./dialogue-data-c1-c2";
import {
  DIALOGUE_SCENARIOS_EXPANSION,
  DIALOGUE_TWISTS_BY_ID,
} from "./dialogue-data-expansion";
import {
  DIALOGUE_LEVEL_ORDER,
  type DialogueLevel,
  type DialogueScenario,
  type DialogueTurn,
} from "./dialogue-types";

const BASE_SCENARIOS: readonly DialogueScenario[] = [
  ...DIALOGUE_SCENARIOS_A1_A2,
  ...DIALOGUE_SCENARIOS_B1_B2,
  ...DIALOGUE_SCENARIOS_C1_C2,
].map((scenario) => {
  const attachedTwist = DIALOGUE_TWISTS_BY_ID[scenario.id];
  return attachedTwist ? { ...scenario, twist: attachedTwist } : scenario;
});

const COMBINED_BY_LEVEL: DialogueScenario[] = [];
for (const level of DIALOGUE_LEVEL_ORDER) {
  COMBINED_BY_LEVEL.push(
    ...BASE_SCENARIOS.filter((s) => s.level === level),
    ...DIALOGUE_SCENARIOS_EXPANSION.filter((s) => s.level === level)
  );
}

/**
 * 30 Gerçek Hayat ABD Diyaloğu (A1–C2 her seviyede 5 senaryo, 30/30 tamamında Sürpriz / B Planı)
 */
export const DIALOGUE_SCENARIOS: readonly DialogueScenario[] = COMBINED_BY_LEVEL;

export const DIALOGUE_TWIST_COUNT = DIALOGUE_SCENARIOS.filter(
  (s) => Boolean(s.twist)
).length;

export type DialogueLevelFilter = "ALL" | "TWIST" | DialogueLevel;

export function filterDialogueScenarios(
  level: DialogueLevelFilter
): DialogueScenario[] {
  if (level === "ALL") return [...DIALOGUE_SCENARIOS];
  if (level === "TWIST") return DIALOGUE_SCENARIOS.filter((s) => Boolean(s.twist));
  return DIALOGUE_SCENARIOS.filter((s) => s.level === level);
}

export function getDialogueScenarioById(id: string): DialogueScenario | null {
  return DIALOGUE_SCENARIOS.find((s) => s.id === id) ?? null;
}

/**
 * Standart akış veya "Sürpriz / B Planı" aktifken oynatılacak kesin tur dizisini döndürür.
 * B Planı yalnızca triggerTurnIndex noktasından itibaren dallanır; önceki turlar ortak kalır.
 */
export function resolveScenarioTurns(
  scenario: DialogueScenario,
  useTwist: boolean
): readonly DialogueTurn[] {
  if (!useTwist || !scenario.twist) {
    return scenario.turns;
  }
  const splitIdx = Math.max(
    0,
    Math.min(scenario.twist.triggerTurnIndex, scenario.turns.length)
  );
  return [...scenario.turns.slice(0, splitIdx), ...scenario.twist.branchTurns];
}

export function resolveScenarioCulturalNote(
  scenario: DialogueScenario,
  useTwist: boolean
): string {
  if (useTwist && scenario.twist) {
    return scenario.twist.culturalNoteTr;
  }
  return scenario.culturalNoteTr;
}
