export type GrammarLevelId = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export const GRAMMAR_LEVEL_IDS: readonly GrammarLevelId[] = [
  "A1",
  "A2",
  "B1",
  "B2",
  "C1",
  "C2",
];

export interface GrammarLevelMeta {
  id: GrammarLevelId;
  title: string;
  subtitle: string;
  goal: string;
}

export interface GrammarFormulaSlot {
  role: string;
  text: string;
  emphasis?: boolean;
}

export interface GrammarFormulaVariant {
  label: string;
  slots: GrammarFormulaSlot[];
  exampleEn: string;
  exampleTr: string;
}

export interface GrammarExample {
  en: string;
  tr: string;
  /** Cümle içinde öne çıkarılacak gramer yapısı (birebir alt dize) */
  highlight: string;
  /** Kısa bağlam etiketi (ör. "Olumlu", "Soru", "İş", "Günlük") */
  context: string;
  /** İnce anlam veya kullanım notu */
  note?: string;
}

export interface GrammarMinimalPair {
  title: string;
  leftEn: string;
  leftTr: string;
  rightEn: string;
  rightTr: string;
  difference: string;
}

export interface GrammarTrap {
  wrong: string;
  right: string;
  tr: string;
  why: string;
}

export interface GrammarClozeExercise {
  id: string;
  type: "cloze";
  promptTr: string;
  /** Boşluk "___" ile işaretlenir */
  sentence: string;
  options: [string, string, string, string];
  answerIndex: 0 | 1 | 2 | 3;
  fullSentence: string;
  explanation: string;
}

export interface GrammarContrastExercise {
  id: string;
  type: "contrast";
  situationTr: string;
  options: [string, string];
  answerIndex: 0 | 1;
  explanation: string;
}

export interface GrammarOrderExercise {
  id: string;
  type: "order";
  promptTr: string;
  /** Doğru sıradaki anlam öbekleri; UI bunları deterministik olarak karıştırır */
  chunks: string[];
  correctSentence: string;
  explanation: string;
}

export interface GrammarErrorFixExercise {
  id: string;
  type: "error-fix";
  promptTr: string;
  /** Hatalı cümlenin dokunulabilir öbekleri */
  tokens: string[];
  /** Hatalı öbeğin indeksi */
  errorIndex: number;
  /** Hatalı öbeğin yerine gelebilecek 3 seçenek */
  fixes: [string, string, string];
  correctFixIndex: 0 | 1 | 2;
  correctSentence: string;
  explanation: string;
}

export type GrammarExercise =
  | GrammarClozeExercise
  | GrammarContrastExercise
  | GrammarOrderExercise
  | GrammarErrorFixExercise;

export interface GrammarTurkishBridge {
  summary: string;
  turkishLogic: string;
  englishLogic: string;
  keyTakeaway: string;
}

export interface GrammarUnit {
  id: string;
  order: number;
  level: GrammarLevelId;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  tags: string[];
  coreRule: string;
  turkishBridge: GrammarTurkishBridge;
  formulas: GrammarFormulaVariant[];
  examples: GrammarExample[];
  minimalPairs: GrammarMinimalPair[];
  traps: GrammarTrap[];
  exercises: GrammarExercise[];
}

export interface GrammarUnitProgress {
  unitId: string;
  lessonRead: boolean;
  /** Doğru çözülen alıştırma kimlikleri */
  solvedExerciseIds: string[];
  /** En az bir kez denenen alıştırma sayısı */
  attempts: number;
  correctAttempts: number;
  lastStudiedAt: number;
}

export interface GrammarMistakeEntry {
  unitId: string;
  exerciseId: string;
  wrongCount: number;
  lastWrongAt: number;
}

export interface GrammarStoreSnapshot {
  version: 1;
  units: Record<string, GrammarUnitProgress>;
  mistakes: Record<string, GrammarMistakeEntry>;
  lastUnitId: string | null;
}

export interface GrammarLevelStats {
  level: GrammarLevelId;
  totalUnits: number;
  completedUnits: number;
  inProgressUnits: number;
  totalExercises: number;
  solvedExercises: number;
  pct: number;
}

export interface GrammarOverallStats {
  totalUnits: number;
  completedUnits: number;
  readUnits: number;
  totalExercises: number;
  solvedExercises: number;
  totalExamples: number;
  totalMinimalPairs: number;
  totalTraps: number;
  mistakeCount: number;
  accuracyPct: number | null;
  overallPct: number;
  byLevel: Record<GrammarLevelId, GrammarLevelStats>;
}
