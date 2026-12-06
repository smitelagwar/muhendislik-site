"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { reviewSrsCard, seedSrsFromStatus } from "./srs";
import { mergeActivityMaps, mergeProgressMaps } from "./sync";
import type {
  ActivityMap,
  EnglishSettings,
  MasteryStatus,
  ProgressRecord,
  SrsRating,
  UndoEntry,
} from "./types";

const DB_NAME = "ingilizce-studyo-v1";
const DB_VERSION = 1;
const STORE_NAME = "kv";
const SNAPSHOT_KEY = "snapshot";
const LS_FALLBACK_KEY = "ingilizce-studyo-v1:snapshot";
const PERSIST_DEBOUNCE_MS = 120;
const MAX_UNDO_ENTRIES = 50;

export const DEFAULT_ENGLISH_SETTINGS: EnglishSettings = {
  accent: "en-US",
  rate: 1,
  autoSpeak: false,
  revealImmediate: false,
  batchSize: 20,
};

interface PersistedSnapshot {
  savedAt: number;
  progress: Record<string, ProgressRecord>;
  settings: EnglishSettings;
  activity: ActivityMap;
}

/**
 * Returns local calendar date key in `YYYY-MM-DD` format.
 */
export function getLocalDayKey(ts = Date.now()): string {
  const date = new Date(ts);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function shiftDayKey(dayKey: string, deltaDays: number): string {
  const parts = dayKey.split("-");
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  const date = new Date(year, month - 1, day + deltaDays);
  return getLocalDayKey(date.getTime());
}

function isDayActive(activity: ActivityMap, dayKey: string): boolean {
  const entry = activity[dayKey];
  if (!entry) return false;
  return (entry.checked ?? 0) + (entry.reviewed ?? 0) > 0;
}

/**
 * Computes consecutive active study days ending today (or yesterday if today is not started yet).
 */
export function computeStreakDays(
  activity: ActivityMap,
  todayKey = getLocalDayKey()
): number {
  let cursor = todayKey;
  if (!isDayActive(activity, cursor)) {
    const yesterday = shiftDayKey(todayKey, -1);
    if (!isDayActive(activity, yesterday)) {
      return 0;
    }
    cursor = yesterday;
  }

  let streak = 0;
  while (isDayActive(activity, cursor)) {
    streak += 1;
    cursor = shiftDayKey(cursor, -1);
    if (streak > 3650) break;
  }
  return streak;
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || typeof window.indexedDB === "undefined") {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readIdbSnapshot(): Promise<PersistedSnapshot | null> {
  const db = await openDatabase();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(SNAPSHOT_KEY);
      req.onsuccess = () => {
        const result = req.result as PersistedSnapshot | undefined;
        resolve(result && typeof result === "object" ? result : null);
      };
      req.onerror = () => resolve(null);
      tx.oncomplete = () => db.close();
      tx.onerror = () => db.close();
      tx.onabort = () => db.close();
    } catch {
      db.close();
      resolve(null);
    }
  });
}

async function writeIdbSnapshot(snapshot: PersistedSnapshot): Promise<boolean> {
  const db = await openDatabase();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put(snapshot, SNAPSHOT_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
      tx.onabort = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

function readLocalStorageSnapshot(): PersistedSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LS_FALLBACK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedSnapshot;
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeLocalStorageSnapshot(snapshot: PersistedSnapshot): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore QuotaExceededError or private-mode restriction; IDB remains primary.
  }
}

async function loadBestSnapshot(): Promise<PersistedSnapshot | null> {
  const [idbSnap, lsSnap] = await Promise.all([
    readIdbSnapshot(),
    Promise.resolve(readLocalStorageSnapshot()),
  ]);

  if (idbSnap && lsSnap) {
    return (lsSnap.savedAt ?? 0) > (idbSnap.savedAt ?? 0) ? lsSnap : idbSnap;
  }
  return idbSnap ?? lsSnap;
}

async function persistSnapshot(
  snapshot: PersistedSnapshot,
  syncBackup = false
): Promise<void> {
  if (syncBackup) {
    // Synchronous backup guards against abrupt tab close before IDB commits.
    writeLocalStorageSnapshot(snapshot);
  }
  const wroteIdb = await writeIdbSnapshot(snapshot);
  if (!wroteIdb && !syncBackup) {
    writeLocalStorageSnapshot(snapshot);
  }
}

function normalizeSettings(raw?: Partial<EnglishSettings>): EnglishSettings {
  if (!raw) return { ...DEFAULT_ENGLISH_SETTINGS };
  return {
    accent: raw.accent === "en-GB" ? "en-GB" : "en-US",
    rate: raw.rate === 0.75 ? 0.75 : 1,
    autoSpeak: Boolean(raw.autoSpeak),
    revealImmediate: Boolean(raw.revealImmediate),
    batchSize:
      raw.batchSize === 50 || raw.batchSize === 0 ? raw.batchSize : 20,
    ...(raw.githubSync ? { githubSync: { ...raw.githubSync } } : {}),
  };
}

export interface UseEnglishStoreResult {
  hydrated: boolean;
  progress: Record<string, ProgressRecord>;
  settings: EnglishSettings;
  activity: ActivityMap;
  undoStack: UndoEntry[];
  setStatus: (id: string, status: MasteryStatus) => void;
  bulkSetStatus: (ids: string[], status: MasteryStatus) => void;
  applySrsReview: (id: string, rating: SrsRating) => void;
  undo: () => UndoEntry | undefined;
  updateSettings: (patch: Partial<EnglishSettings>) => void;
  mergeProgress: (
    incomingProgress: Record<string, ProgressRecord>,
    incomingActivity?: ActivityMap,
    mode?: "merge" | "replace"
  ) => { added: number; updated: number };
  resetAllProgress: () => void;
  streakDays: number;
  todayChecked: number;
  todayReviewed: number;
}

export function useEnglishStore(): UseEnglishStoreResult {
  const [hydrated, setHydrated] = useState(false);
  const [progress, setProgress] = useState<Record<string, ProgressRecord>>({});
  const [settings, setSettings] = useState<EnglishSettings>(() => ({
    ...DEFAULT_ENGLISH_SETTINGS,
  }));
  const [activity, setActivity] = useState<ActivityMap>({});
  const [undoStack, setUndoStack] = useState<UndoEntry[]>([]);

  const stateRef = useRef<{
    progress: Record<string, ProgressRecord>;
    settings: EnglishSettings;
    activity: ActivityMap;
  }>({
    progress: {},
    settings: { ...DEFAULT_ENGLISH_SETTINGS },
    activity: {},
  });
  const undoRef = useRef<UndoEntry[]>([]);
  const hydratedRef = useRef(false);
  const dirtyRef = useRef(false);
  const persistTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flushPersist = useCallback((syncBackup: boolean) => {
    if (!hydratedRef.current) return;
    if (persistTimerRef.current !== null) {
      clearTimeout(persistTimerRef.current);
      persistTimerRef.current = null;
    }
    dirtyRef.current = false;
    const snapshot: PersistedSnapshot = {
      savedAt: Date.now(),
      progress: stateRef.current.progress,
      settings: stateRef.current.settings,
      activity: stateRef.current.activity,
    };
    void persistSnapshot(snapshot, syncBackup);
  }, []);

  const schedulePersist = useCallback(() => {
    if (!hydratedRef.current) return;
    dirtyRef.current = true;
    if (persistTimerRef.current !== null) {
      clearTimeout(persistTimerRef.current);
    }
    persistTimerRef.current = setTimeout(() => {
      persistTimerRef.current = null;
      flushPersist(false);
    }, PERSIST_DEBOUNCE_MS);
  }, [flushPersist]);

  useEffect(() => {
    let cancelled = false;
    void loadBestSnapshot().then((snap) => {
      if (cancelled) return;
      if (snap) {
        const nextProgress = snap.progress ?? {};
        const nextSettings = normalizeSettings(snap.settings);
        const nextActivity = snap.activity ?? {};
        stateRef.current = {
          progress: nextProgress,
          settings: nextSettings,
          activity: nextActivity,
        };
        setProgress(nextProgress);
        setSettings(nextSettings);
        setActivity(nextActivity);
      }
      hydratedRef.current = true;
      setHydrated(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handlePageHide = () => {
      if (dirtyRef.current) {
        flushPersist(true);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden" && dirtyRef.current) {
        flushPersist(true);
      }
    };

    window.addEventListener("pagehide", handlePageHide);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (dirtyRef.current) {
        flushPersist(true);
      }
    };
  }, [flushPersist]);

  const setStatus = useCallback(
    (id: string, status: MasteryStatus) => {
      const now = Date.now();
      const prev = stateRef.current.progress[id];
      const nextSrs = seedSrsFromStatus(status, prev?.srs, now);
      const nextRecord: ProgressRecord = {
        id,
        status,
        updatedAt: now,
        ...(nextSrs ? { srs: nextSrs } : {}),
        ...(prev?.note !== undefined ? { note: prev.note } : {}),
      };

      const nextProgress = {
        ...stateRef.current.progress,
        [id]: nextRecord,
      };
      stateRef.current.progress = nextProgress;
      setProgress(nextProgress);

      const entry: UndoEntry = {
        id,
        prev,
        next: nextRecord,
        timestamp: now,
      };
      const nextUndo = [...undoRef.current.slice(-(MAX_UNDO_ENTRIES - 1)), entry];
      undoRef.current = nextUndo;
      setUndoStack(nextUndo);

      if (status !== "none") {
        const dayKey = getLocalDayKey(now);
        const prevDay = stateRef.current.activity[dayKey] ?? {
          checked: 0,
          reviewed: 0,
        };
        const nextActivity: ActivityMap = {
          ...stateRef.current.activity,
          [dayKey]: {
            checked: prevDay.checked + 1,
            reviewed: prevDay.reviewed,
          },
        };
        stateRef.current.activity = nextActivity;
        setActivity(nextActivity);
      }

      schedulePersist();
    },
    [schedulePersist]
  );

  const bulkSetStatus = useCallback(
    (ids: string[], status: MasteryStatus) => {
      if (ids.length === 0) return;
      const now = Date.now();
      const nextProgress = { ...stateRef.current.progress };
      const addedUndo: UndoEntry[] = [];
      let changedCount = 0;

      for (let i = 0; i < ids.length; i += 1) {
        const id = ids[i];
        const prev = nextProgress[id];
        const nextSrs = seedSrsFromStatus(status, prev?.srs, now);
        const nextRecord: ProgressRecord = {
          id,
          status,
          updatedAt: now,
          ...(nextSrs ? { srs: nextSrs } : {}),
          ...(prev?.note !== undefined ? { note: prev.note } : {}),
        };
        nextProgress[id] = nextRecord;
        addedUndo.push({ id, prev, next: nextRecord, timestamp: now });
        changedCount += 1;
      }

      stateRef.current.progress = nextProgress;
      setProgress(nextProgress);

      const combinedUndo = [...undoRef.current, ...addedUndo].slice(
        -MAX_UNDO_ENTRIES
      );
      undoRef.current = combinedUndo;
      setUndoStack(combinedUndo);

      if (status !== "none" && changedCount > 0) {
        const dayKey = getLocalDayKey(now);
        const prevDay = stateRef.current.activity[dayKey] ?? {
          checked: 0,
          reviewed: 0,
        };
        const nextActivity: ActivityMap = {
          ...stateRef.current.activity,
          [dayKey]: {
            checked: prevDay.checked + changedCount,
            reviewed: prevDay.reviewed,
          },
        };
        stateRef.current.activity = nextActivity;
        setActivity(nextActivity);
      }

      schedulePersist();
    },
    [schedulePersist]
  );

  const applySrsReview = useCallback(
    (id: string, rating: SrsRating) => {
      const now = Date.now();
      const prev = stateRef.current.progress[id];
      const { srs, nextStatus } = reviewSrsCard(prev?.srs, rating, now);
      const nextRecord: ProgressRecord = {
        id,
        status: nextStatus,
        updatedAt: now,
        srs,
        ...(prev?.note !== undefined ? { note: prev.note } : {}),
      };

      const nextProgress = {
        ...stateRef.current.progress,
        [id]: nextRecord,
      };
      stateRef.current.progress = nextProgress;
      setProgress(nextProgress);

      const entry: UndoEntry = {
        id,
        prev,
        next: nextRecord,
        timestamp: now,
      };
      const nextUndo = [...undoRef.current.slice(-(MAX_UNDO_ENTRIES - 1)), entry];
      undoRef.current = nextUndo;
      setUndoStack(nextUndo);

      const dayKey = getLocalDayKey(now);
      const prevDay = stateRef.current.activity[dayKey] ?? {
        checked: 0,
        reviewed: 0,
      };
      const nextActivity: ActivityMap = {
        ...stateRef.current.activity,
        [dayKey]: {
          checked: prevDay.checked,
          reviewed: prevDay.reviewed + 1,
        },
      };
      stateRef.current.activity = nextActivity;
      setActivity(nextActivity);

      schedulePersist();
    },
    [schedulePersist]
  );

  const undo = useCallback((): UndoEntry | undefined => {
    const stack = undoRef.current;
    if (stack.length === 0) return undefined;

    const entry = stack[stack.length - 1];
    const nextUndo = stack.slice(0, -1);
    undoRef.current = nextUndo;
    setUndoStack(nextUndo);

    const nextProgress = { ...stateRef.current.progress };
    if (entry.prev) {
      nextProgress[entry.id] = entry.prev;
    } else {
      delete nextProgress[entry.id];
    }
    stateRef.current.progress = nextProgress;
    setProgress(nextProgress);

    schedulePersist();
    return entry;
  }, [schedulePersist]);

  const updateSettings = useCallback(
    (patch: Partial<EnglishSettings>) => {
      const nextSettings = normalizeSettings({
        ...stateRef.current.settings,
        ...patch,
      });
      stateRef.current.settings = nextSettings;
      setSettings(nextSettings);
      schedulePersist();
    },
    [schedulePersist]
  );

  const mergeProgress = useCallback(
    (
      incomingProgress: Record<string, ProgressRecord>,
      incomingActivity?: ActivityMap,
      mode: "merge" | "replace" = "merge"
    ): { added: number; updated: number } => {
      let added = 0;
      let updated = 0;
      let nextProgress: Record<string, ProgressRecord>;
      let nextActivity = stateRef.current.activity;

      if (mode === "replace") {
        nextProgress = { ...incomingProgress };
        added = Object.keys(incomingProgress).length;
        if (incomingActivity) {
          nextActivity = { ...incomingActivity };
        }
      } else {
        const merged = mergeProgressMaps(
          stateRef.current.progress,
          incomingProgress
        );
        nextProgress = merged.merged;
        added = merged.added;
        updated = merged.updated;
        if (incomingActivity) {
          nextActivity = mergeActivityMaps(
            stateRef.current.activity,
            incomingActivity
          );
        }
      }

      stateRef.current.progress = nextProgress;
      stateRef.current.activity = nextActivity;
      setProgress(nextProgress);
      setActivity(nextActivity);

      flushPersist(true);
      return { added, updated };
    },
    [flushPersist]
  );

  const resetAllProgress = useCallback(() => {
    stateRef.current.progress = {};
    stateRef.current.activity = {};
    undoRef.current = [];
    setProgress({});
    setActivity({});
    setUndoStack([]);
    flushPersist(true);
  }, [flushPersist]);

  const todayKey = getLocalDayKey();
  const streakDays = useMemo(
    () => computeStreakDays(activity, todayKey),
    [activity, todayKey]
  );
  const todayStats = activity[todayKey];
  const todayChecked = todayStats?.checked ?? 0;
  const todayReviewed = todayStats?.reviewed ?? 0;

  return {
    hydrated,
    progress,
    settings,
    activity,
    undoStack,
    setStatus,
    bulkSetStatus,
    applySrsReview,
    undo,
    updateSettings,
    mergeProgress,
    resetAllProgress,
    streakDays,
    todayChecked,
    todayReviewed,
  };
}
