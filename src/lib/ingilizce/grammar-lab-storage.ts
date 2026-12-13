"use client";

import { useCallback, useEffect, useState } from "react";
import {
  createEmptyGrammarLabSnapshot,
  normalizeGrammarLabSnapshot,
  recordLabMethodCompletion,
  recordLabMistake,
  recordLabSrsReview,
  recordTopicDrillCompletion,
  removeLabSrsEntry,
  type RecordLabMistakePayload,
} from "./grammar-lab-srs";
import type {
  GrammarLabMethodId,
  GrammarLabSnapshot,
} from "./grammar-lab-types";

export const GRAMMAR_LAB_STORAGE_KEY = "ingilizce-grammar-lab-v1:store";

function readSnapshotFromStorage(): GrammarLabSnapshot {
  if (typeof window === "undefined") {
    return createEmptyGrammarLabSnapshot();
  }
  try {
    const raw = window.localStorage.getItem(GRAMMAR_LAB_STORAGE_KEY);
    if (!raw) return createEmptyGrammarLabSnapshot();
    return normalizeGrammarLabSnapshot(JSON.parse(raw));
  } catch {
    return createEmptyGrammarLabSnapshot();
  }
}

function writeSnapshotToStorage(snapshot: GrammarLabSnapshot): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      GRAMMAR_LAB_STORAGE_KEY,
      JSON.stringify(snapshot)
    );
  } catch {
    // Depolama kotası veya gizli mod kısıtında bellek içi durum çalışır.
  }
}

export function useGrammarLabStore() {
  const [snapshot, setSnapshot] = useState<GrammarLabSnapshot>(() =>
    createEmptyGrammarLabSnapshot()
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSnapshot(readSnapshotFromStorage());
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const updateSnapshot = useCallback(
    (updater: (prev: GrammarLabSnapshot) => GrammarLabSnapshot) => {
      setSnapshot((prev) => {
        const next = updater(prev);
        writeSnapshotToStorage(next);
        return next;
      });
    },
    []
  );

  const markCompleted = useCallback(
    (methodId: GrammarLabMethodId, itemId: string) => {
      updateSnapshot((prev) => recordLabMethodCompletion(prev, methodId, itemId));
    },
    [updateSnapshot]
  );

  const markTopicDrillCompleted = useCallback(
    (topicId: string, drillId: string) => {
      updateSnapshot((prev) =>
        recordTopicDrillCompletion(prev, topicId, drillId)
      );
    },
    [updateSnapshot]
  );

  const recordMistake = useCallback(
    (payload: RecordLabMistakePayload) => {
      updateSnapshot((prev) => recordLabMistake(prev, payload, Date.now()));
    },
    [updateSnapshot]
  );

  const recordSrsReview = useCallback(
    (entryId: string, correct: boolean) => {
      updateSnapshot((prev) =>
        recordLabSrsReview(prev, entryId, correct, Date.now())
      );
    },
    [updateSnapshot]
  );

  const removeMistake = useCallback(
    (entryId: string) => {
      updateSnapshot((prev) => removeLabSrsEntry(prev, entryId));
    },
    [updateSnapshot]
  );

  const resetAllLab = useCallback(() => {
    const empty = createEmptyGrammarLabSnapshot();
    writeSnapshotToStorage(empty);
    setSnapshot(empty);
  }, []);

  return {
    hydrated,
    snapshot,
    markCompleted,
    markTopicDrillCompleted,
    recordMistake,
    recordSrsReview,
    removeMistake,
    resetAllLab,
  };
}
