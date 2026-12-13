"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  GrammarMistakeEntry,
  GrammarStoreSnapshot,
  GrammarUnitProgress,
} from "./grammar-types";

const GRAMMAR_STORAGE_KEY = "ingilizce-grammar-v1:progress";

export function createEmptyGrammarSnapshot(): GrammarStoreSnapshot {
  return {
    version: 1,
    units: {},
    mistakes: {},
    lastUnitId: null,
  };
}

export function normalizeGrammarSnapshot(raw: unknown): GrammarStoreSnapshot {
  const base = createEmptyGrammarSnapshot();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;
  const obj = raw as Record<string, unknown>;

  const units: Record<string, GrammarUnitProgress> = {};
  if (obj.units && typeof obj.units === "object" && !Array.isArray(obj.units)) {
    for (const [unitId, val] of Object.entries(
      obj.units as Record<string, unknown>
    )) {
      if (!val || typeof val !== "object" || Array.isArray(val)) continue;
      const rec = val as Record<string, unknown>;
      const solved = Array.isArray(rec.solvedExerciseIds)
        ? Array.from(
            new Set(
              rec.solvedExerciseIds.filter(
                (x): x is string => typeof x === "string" && x.length > 0
              )
            )
          )
        : [];
      units[unitId] = {
        unitId,
        lessonRead: Boolean(rec.lessonRead),
        solvedExerciseIds: solved,
        attempts:
          typeof rec.attempts === "number" && Number.isFinite(rec.attempts)
            ? Math.max(0, Math.floor(rec.attempts))
            : 0,
        correctAttempts:
          typeof rec.correctAttempts === "number" &&
          Number.isFinite(rec.correctAttempts)
            ? Math.max(0, Math.floor(rec.correctAttempts))
            : 0,
        lastStudiedAt:
          typeof rec.lastStudiedAt === "number" &&
          Number.isFinite(rec.lastStudiedAt)
            ? rec.lastStudiedAt
            : 0,
      };
    }
  }

  const mistakes: Record<string, GrammarMistakeEntry> = {};
  if (
    obj.mistakes &&
    typeof obj.mistakes === "object" &&
    !Array.isArray(obj.mistakes)
  ) {
    for (const [exerciseId, val] of Object.entries(
      obj.mistakes as Record<string, unknown>
    )) {
      if (!val || typeof val !== "object" || Array.isArray(val)) continue;
      const rec = val as Record<string, unknown>;
      if (typeof rec.unitId !== "string" || !rec.unitId) continue;
      mistakes[exerciseId] = {
        unitId: rec.unitId,
        exerciseId,
        wrongCount:
          typeof rec.wrongCount === "number" && Number.isFinite(rec.wrongCount)
            ? Math.max(1, Math.floor(rec.wrongCount))
            : 1,
        lastWrongAt:
          typeof rec.lastWrongAt === "number" &&
          Number.isFinite(rec.lastWrongAt)
            ? rec.lastWrongAt
            : 0,
      };
    }
  }

  return {
    version: 1,
    units,
    mistakes,
    lastUnitId: typeof obj.lastUnitId === "string" ? obj.lastUnitId : null,
  };
}

export function markGrammarLessonRead(
  snapshot: GrammarStoreSnapshot,
  unitId: string,
  now = Date.now()
): GrammarStoreSnapshot {
  const prev = snapshot.units[unitId];
  const nextUnit: GrammarUnitProgress = {
    unitId,
    lessonRead: true,
    solvedExerciseIds: prev?.solvedExerciseIds ?? [],
    attempts: prev?.attempts ?? 0,
    correctAttempts: prev?.correctAttempts ?? 0,
    lastStudiedAt: now,
  };

  return {
    ...snapshot,
    lastUnitId: unitId,
    units: {
      ...snapshot.units,
      [unitId]: nextUnit,
    },
  };
}

export function recordGrammarExerciseAttempt(
  snapshot: GrammarStoreSnapshot,
  unitId: string,
  exerciseId: string,
  correct: boolean,
  now = Date.now()
): GrammarStoreSnapshot {
  const prev = snapshot.units[unitId];
  const solvedSet = new Set(prev?.solvedExerciseIds ?? []);
  if (correct) {
    solvedSet.add(exerciseId);
  }

  const nextUnit: GrammarUnitProgress = {
    unitId,
    lessonRead: prev?.lessonRead ?? true,
    solvedExerciseIds: Array.from(solvedSet),
    attempts: (prev?.attempts ?? 0) + 1,
    correctAttempts: (prev?.correctAttempts ?? 0) + (correct ? 1 : 0),
    lastStudiedAt: now,
  };

  const nextMistakes = { ...snapshot.mistakes };
  if (correct) {
    delete nextMistakes[exerciseId];
  } else {
    const existing = nextMistakes[exerciseId];
    nextMistakes[exerciseId] = {
      unitId,
      exerciseId,
      wrongCount: (existing?.wrongCount ?? 0) + 1,
      lastWrongAt: now,
    };
  }

  return {
    ...snapshot,
    lastUnitId: unitId,
    units: {
      ...snapshot.units,
      [unitId]: nextUnit,
    },
    mistakes: nextMistakes,
  };
}

export function resetGrammarUnitProgress(
  snapshot: GrammarStoreSnapshot,
  unitId: string
): GrammarStoreSnapshot {
  const nextUnits = { ...snapshot.units };
  delete nextUnits[unitId];

  const nextMistakes = { ...snapshot.mistakes };
  for (const [exId, entry] of Object.entries(nextMistakes)) {
    if (entry.unitId === unitId) {
      delete nextMistakes[exId];
    }
  }

  return {
    ...snapshot,
    units: nextUnits,
    mistakes: nextMistakes,
  };
}

function readGrammarSnapshotFromStorage(): GrammarStoreSnapshot {
  if (typeof window === "undefined") return createEmptyGrammarSnapshot();
  try {
    const raw = window.localStorage.getItem(GRAMMAR_STORAGE_KEY);
    if (!raw) return createEmptyGrammarSnapshot();
    return normalizeGrammarSnapshot(JSON.parse(raw));
  } catch {
    return createEmptyGrammarSnapshot();
  }
}

function writeGrammarSnapshotToStorage(snapshot: GrammarStoreSnapshot): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(GRAMMAR_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Kota veya gizli sekme durumunda bellek içi ilerleme korunur.
  }
}

export interface UseGrammarStoreResult {
  snapshot: GrammarStoreSnapshot;
  markLessonRead: (unitId: string) => void;
  recordAttempt: (
    unitId: string,
    exerciseId: string,
    correct: boolean
  ) => void;
  resetUnit: (unitId: string) => void;
  resetAllGrammar: () => void;
}

export function useGrammarStore(): UseGrammarStoreResult {
  const [snapshot, setSnapshot] = useState<GrammarStoreSnapshot>(() =>
    readGrammarSnapshotFromStorage()
  );
  const snapshotRef = useRef<GrammarStoreSnapshot>(snapshot);

  useEffect(() => {
    snapshotRef.current = snapshot;
  }, [snapshot]);

  const commit = useCallback((next: GrammarStoreSnapshot) => {
    snapshotRef.current = next;
    setSnapshot(next);
    writeGrammarSnapshotToStorage(next);
  }, []);

  const markLessonRead = useCallback(
    (unitId: string) => {
      commit(markGrammarLessonRead(snapshotRef.current, unitId));
    },
    [commit]
  );

  const recordAttempt = useCallback(
    (unitId: string, exerciseId: string, correct: boolean) => {
      commit(
        recordGrammarExerciseAttempt(
          snapshotRef.current,
          unitId,
          exerciseId,
          correct
        )
      );
    },
    [commit]
  );

  const resetUnit = useCallback(
    (unitId: string) => {
      commit(resetGrammarUnitProgress(snapshotRef.current, unitId));
    },
    [commit]
  );

  const resetAllGrammar = useCallback(() => {
    commit(createEmptyGrammarSnapshot());
  }, [commit]);

  return useMemo(
    () => ({
      snapshot,
      markLessonRead,
      recordAttempt,
      resetUnit,
      resetAllGrammar,
    }),
    [snapshot, markLessonRead, recordAttempt, resetUnit, resetAllGrammar]
  );
}
