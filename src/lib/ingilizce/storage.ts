"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { configureSpeechPreferences } from "./speech";
import { mergeProgressMaps } from "./sync";
import { isThemeMode } from "./theme";
import {
  DEFAULT_LOCAL_NEURAL_TR_VOICE,
  DEFAULT_TTS_ENGINE,
  DEFAULT_TTS_VOICE,
  isTtsEngineId,
  resolveLocalNeuralTurkishVoiceId,
  resolveVoiceForEngine,
} from "./tts-catalog";
import {
  DECK_IDS,
  normalizeMasteryStatus,
  type CustomWeakWord,
  type DeckCursorMap,
  type DeckId,
  type EnglishSettings,
  type MasteryStatus,
  type ProgressRecord,
  type UndoEntry,
} from "./types";

function isValidDeckId(value: unknown): value is DeckId {
  return typeof value === "string" && (DECK_IDS as readonly string[]).includes(value);
}

const DB_NAME = "ingilizce-studyo-v1";
const DB_VERSION = 1;
const STORE_NAME = "kv";
const SNAPSHOT_KEY = "snapshot";
const LS_FALLBACK_KEY = "ingilizce-studyo-v1:snapshot";
// 380ms'lik kart çıkış animasyonunun ortasında senkron JSON.stringify takılması yaratmamak için
// animasyon bittikten sonra (520ms) boşta yazar; sayfa kapanırken (pagehide/hidden) anında yazar.
const PERSIST_DEBOUNCE_MS = 520;
export const MAX_UNDO_ENTRIES = 20;

export const DEFAULT_ENGLISH_SETTINGS: EnglishSettings = {
  theme: "dark",
  accent: "en-US",
  rate: 1,
  ttsEngine: DEFAULT_TTS_ENGINE,
  ttsVoice: DEFAULT_TTS_VOICE,
  ttsTurkishVoice: DEFAULT_LOCAL_NEURAL_TR_VOICE,
  autoSpeak: false,
  revealImmediate: false,
  skipKnown: true,
  direction: "en-tr",
  order: "sequential",
  listeningMode: false,
  listeningPauseSec: 2,
  listeningSpeakTurkish: true,
  listeningSpeakExample: true,
  exampleLayout: "carousel",
  sentenceReadingMode: "color-sync",
  haptics: true,
};

export function createDefaultDeckCursors(): DeckCursorMap {
  return {
    A1: 0,
    A2: 0,
    B1: 0,
    B2: 0,
    C1: 0,
    C2: 0,
    PV: 0,
    GK: 0,
    ED: 0,
    WEAK: 0,
  };
}

interface PersistedSnapshot {
  savedAt: number;
  progress: Record<string, ProgressRecord>;
  customWeakWords?: Record<string, CustomWeakWord>;
  settings: EnglishSettings;
  deckCursor?: Partial<DeckCursorMap>;
  lastActiveDeck?: DeckId | null;
}

export function normalizeCustomWeakWords(
  raw: unknown
): Record<string, CustomWeakWord> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }
  const out: Record<string, CustomWeakWord> = {};
  for (const [key, entry] of Object.entries(raw as Record<string, unknown>)) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const rec = entry as Record<string, unknown>;
    const id = typeof rec.id === "string" && rec.id.trim() ? rec.id.trim() : key;
    const w = typeof rec.w === "string" ? rec.w.trim() : "";
    const tr = typeof rec.tr === "string" ? rec.tr.trim() : "";
    if (!id || !w || !tr) continue;
    const addedAt =
      typeof rec.addedAt === "number" && Number.isFinite(rec.addedAt)
        ? rec.addedAt
        : 0;
    out[id] = {
      id,
      w,
      tr,
      ...(typeof rec.p === "string" && rec.p.trim() ? { p: rec.p.trim() } : {}),
      ...(typeof rec.ex === "string" && rec.ex.trim()
        ? { ex: rec.ex.trim() }
        : {}),
      ...(typeof rec.ext === "string" && rec.ext.trim()
        ? { ext: rec.ext.trim() }
        : {}),
      ...(typeof rec.sourceWord === "string" && rec.sourceWord.trim()
        ? { sourceWord: rec.sourceWord.trim() }
        : {}),
      addedAt,
    };
  }
  return out;
}

/**
 * IndexedDB veya localStorage'dan okunan ham ilerleme kayıtlarını
 * eski durum eşlemesiyle ("emin-degilim" -> "bilmiyorum", "aktif" -> "biliyorum")
 * yeni modele kayıpsız dönüştürür.
 */
export function migrateProgressMap(
  raw: unknown
): Record<string, ProgressRecord> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }

  const out: Record<string, ProgressRecord> = {};
  for (const [key, entry] of Object.entries(raw as Record<string, unknown>)) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const rec = entry as Record<string, unknown>;
    const id = typeof rec.id === "string" && rec.id.trim() ? rec.id : key;
    const status = normalizeMasteryStatus(rec.status);
    if (!status) continue;
    const updatedAt =
      typeof rec.updatedAt === "number" && Number.isFinite(rec.updatedAt)
        ? rec.updatedAt
        : 0;
    const note = typeof rec.note === "string" ? rec.note : undefined;
    out[id] = {
      id,
      status,
      updatedAt,
      ...(note !== undefined ? { note } : {}),
    };
  }
  return out;
}

export function normalizeSettings(
  raw?: Partial<EnglishSettings>
): EnglishSettings {
  if (!raw) return { ...DEFAULT_ENGLISH_SETTINGS };
  const ttsEngine = isTtsEngineId(raw.ttsEngine)
    ? raw.ttsEngine
    : DEFAULT_TTS_ENGINE;
  const ttsVoice = resolveVoiceForEngine(ttsEngine, raw.ttsVoice);
  const ttsTurkishVoice = resolveLocalNeuralTurkishVoiceId(raw.ttsTurkishVoice);
  return {
    theme: isThemeMode(raw.theme) ? raw.theme : DEFAULT_ENGLISH_SETTINGS.theme,
    accent: raw.accent === "en-GB" ? "en-GB" : "en-US",
    rate: raw.rate === 0.75 ? 0.75 : 1,
    ttsEngine,
    ttsVoice,
    ttsTurkishVoice,
    autoSpeak: Boolean(raw.autoSpeak),
    revealImmediate: Boolean(raw.revealImmediate),
    skipKnown: raw.skipKnown === undefined ? true : Boolean(raw.skipKnown),
    direction: raw.direction === "tr-en" ? "tr-en" : "en-tr",
    order: raw.order === "shuffle" ? "shuffle" : "sequential",
    listeningMode: Boolean(raw.listeningMode),
    listeningPauseSec:
      raw.listeningPauseSec === 3 || raw.listeningPauseSec === 4
        ? raw.listeningPauseSec
        : 2,
    listeningSpeakTurkish:
      raw.listeningSpeakTurkish === undefined
        ? true
        : Boolean(raw.listeningSpeakTurkish),
    listeningSpeakExample:
      raw.listeningSpeakExample === undefined
        ? true
        : Boolean(raw.listeningSpeakExample),
    exampleLayout: raw.exampleLayout === "list" ? "list" : "carousel",
    sentenceReadingMode:
      raw.sentenceReadingMode === "sync-only" ||
      raw.sentenceReadingMode === "off"
        ? raw.sentenceReadingMode
        : "color-sync",
    haptics: raw.haptics === undefined ? true : Boolean(raw.haptics),
  };
}

export function normalizeDeckCursors(
  raw?: Partial<DeckCursorMap> | Record<string, unknown>
): DeckCursorMap {
  const base = createDefaultDeckCursors();
  if (!raw || typeof raw !== "object") return base;
  const source = raw as Record<string, unknown>;
  for (const deckId of DECK_IDS) {
    const val = source[deckId];
    if (typeof val === "number" && Number.isFinite(val) && val >= 0) {
      base[deckId] = Math.floor(val);
    }
  }
  return base;
}

let cachedDbPromise: Promise<IDBDatabase | null> | null = null;

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || typeof window.indexedDB === "undefined") {
    return Promise.resolve(null);
  }
  if (cachedDbPromise) {
    return cachedDbPromise;
  }

  cachedDbPromise = new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          cachedDbPromise = null;
        };
        db.onclose = () => {
          cachedDbPromise = null;
        };
        resolve(db);
      };
      request.onerror = () => {
        cachedDbPromise = null;
        resolve(null);
      };
      request.onblocked = () => {
        cachedDbPromise = null;
        resolve(null);
      };
    } catch {
      cachedDbPromise = null;
      resolve(null);
    }
  });

  return cachedDbPromise;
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
      tx.onerror = () => resolve(null);
      tx.onabort = () => resolve(null);
    } catch {
      cachedDbPromise = null;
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
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      cachedDbPromise = null;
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
    // Gizli sekme veya kota sınırında IDB birincil kayıt olarak kalır.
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

async function persistSnapshot(snapshot: PersistedSnapshot): Promise<void> {
  // Sekme aniden kapansa bile son durumu korumak için senkron yedek önce yazılır.
  writeLocalStorageSnapshot(snapshot);
  await writeIdbSnapshot(snapshot);
}

export interface CursorAdvanceOptions {
  deckId: DeckId;
  prevCursor?: number;
  nextCursor?: number;
}

export interface ProgressMutationState {
  progress: Record<string, ProgressRecord>;
  deckCursor: DeckCursorMap;
  undoStack: UndoEntry[];
}

/**
 * Saf durum ve konum güncelleme yardımcısı (son 20 geri al kaydını korur).
 */
export function applyStatusMutation(
  state: ProgressMutationState,
  id: string,
  status: MasteryStatus,
  cursorAdvance?: CursorAdvanceOptions,
  now = Date.now(),
  recordUndo = true
): ProgressMutationState {
  const prev = state.progress[id];
  const nextRecord: ProgressRecord = {
    id,
    status,
    updatedAt: now,
    ...(prev?.note !== undefined ? { note: prev.note } : {}),
  };

  const nextProgress = {
    ...state.progress,
    [id]: nextRecord,
  };

  const nextCursors: DeckCursorMap =
    cursorAdvance && cursorAdvance.nextCursor !== undefined
      ? {
          ...state.deckCursor,
          [cursorAdvance.deckId]: Math.max(
            0,
            Math.floor(cursorAdvance.nextCursor)
          ),
        }
      : state.deckCursor;

  if (!recordUndo) {
    return {
      progress: nextProgress,
      deckCursor: nextCursors,
      undoStack: state.undoStack,
    };
  }

  const entry: UndoEntry = {
    id,
    prev,
    next: nextRecord,
    ...(cursorAdvance
      ? {
          deckId: cursorAdvance.deckId,
          ...(cursorAdvance.prevCursor !== undefined
            ? { prevCursor: cursorAdvance.prevCursor }
            : {}),
        }
      : {}),
    timestamp: now,
  };

  const nextUndo = [...state.undoStack.slice(-(MAX_UNDO_ENTRIES - 1)), entry];

  return {
    progress: nextProgress,
    deckCursor: nextCursors,
    undoStack: nextUndo,
  };
}

/**
 * Son işlemi geri alır; kart durumunu ve varsa deste konumunu önceki haline döndürür.
 */
export function applyUndoMutation(
  state: ProgressMutationState
): { nextState: ProgressMutationState; undone?: UndoEntry } {
  if (state.undoStack.length === 0) {
    return { nextState: state, undone: undefined };
  }

  const entry = state.undoStack[state.undoStack.length - 1];
  const nextUndo = state.undoStack.slice(0, -1);

  const nextProgress = { ...state.progress };
  if (entry.prev) {
    nextProgress[entry.id] = entry.prev;
  } else {
    delete nextProgress[entry.id];
  }

  const nextCursors: DeckCursorMap =
    entry.deckId !== undefined && entry.prevCursor !== undefined
      ? {
          ...state.deckCursor,
          [entry.deckId]: Math.max(0, Math.floor(entry.prevCursor)),
        }
      : state.deckCursor;

  return {
    nextState: {
      progress: nextProgress,
      deckCursor: nextCursors,
      undoStack: nextUndo,
    },
    undone: entry,
  };
}

export interface UseEnglishStoreResult {
  hydrated: boolean;
  progress: Record<string, ProgressRecord>;
  customWeakWords: Record<string, CustomWeakWord>;
  settings: EnglishSettings;
  deckCursor: DeckCursorMap;
  lastActiveDeck: DeckId | null;
  undoStack: UndoEntry[];
  setStatus: (
    id: string,
    status: MasteryStatus,
    cursorAdvance?: CursorAdvanceOptions,
    options?: { recordUndo?: boolean }
  ) => void;
  addWeakWordFromLookup: (
    entry:
      | { kind: "lexicon"; id: string }
      | { kind: "custom"; customWord: CustomWeakWord }
  ) => void;
  removeWeakWordFromLookup: (id: string) => void;
  setDeckCursor: (deckId: DeckId, cursor: number) => void;
  setLastActiveDeck: (deckId: DeckId | null) => void;
  undo: () => UndoEntry | undefined;
  updateSettings: (patch: Partial<EnglishSettings>) => void;
  mergeImportedProgress: (
    incomingProgress: Record<string, ProgressRecord>,
    incomingSettings?: Partial<EnglishSettings>,
    incomingCursors?: Partial<DeckCursorMap>
  ) => { added: number; updated: number };
  resetAllProgress: () => void;
}

export function useEnglishStore(): UseEnglishStoreResult {
  const [hydrated, setHydrated] = useState(false);
  const [progress, setProgress] = useState<Record<string, ProgressRecord>>({});
  const [customWeakWords, setCustomWeakWords] = useState<
    Record<string, CustomWeakWord>
  >({});
  const [settings, setSettings] = useState<EnglishSettings>(() => ({
    ...DEFAULT_ENGLISH_SETTINGS,
  }));
  const [deckCursor, setDeckCursorState] = useState<DeckCursorMap>(() =>
    createDefaultDeckCursors()
  );
  const [lastActiveDeck, setLastActiveDeckState] = useState<DeckId | null>(null);
  const [undoStack, setUndoStack] = useState<UndoEntry[]>([]);

  const stateRef = useRef<{
    progress: Record<string, ProgressRecord>;
    customWeakWords: Record<string, CustomWeakWord>;
    settings: EnglishSettings;
    deckCursor: DeckCursorMap;
    lastActiveDeck: DeckId | null;
  }>({
    progress: {},
    customWeakWords: {},
    settings: { ...DEFAULT_ENGLISH_SETTINGS },
    deckCursor: createDefaultDeckCursors(),
    lastActiveDeck: null,
  });
  const undoRef = useRef<UndoEntry[]>([]);
  const hydratedRef = useRef(false);
  const dirtyRef = useRef(false);
  const persistTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const idleHandleRef = useRef<number | null>(null);

  const cancelScheduledPersist = useCallback(() => {
    if (persistTimerRef.current !== null) {
      clearTimeout(persistTimerRef.current);
      persistTimerRef.current = null;
    }
    if (
      idleHandleRef.current !== null &&
      typeof window !== "undefined" &&
      "cancelIdleCallback" in window
    ) {
      (
        window as unknown as { cancelIdleCallback: (id: number) => void }
      ).cancelIdleCallback(idleHandleRef.current);
      idleHandleRef.current = null;
    }
  }, []);

  const flushPersist = useCallback(() => {
    if (!hydratedRef.current) return;
    cancelScheduledPersist();
    dirtyRef.current = false;
    const snapshot: PersistedSnapshot = {
      savedAt: Date.now(),
      progress: stateRef.current.progress,
      customWeakWords: stateRef.current.customWeakWords,
      settings: stateRef.current.settings,
      deckCursor: stateRef.current.deckCursor,
      lastActiveDeck: stateRef.current.lastActiveDeck,
    };
    void persistSnapshot(snapshot);
  }, [cancelScheduledPersist]);

  const schedulePersist = useCallback(() => {
    if (!hydratedRef.current) return;
    dirtyRef.current = true;
    cancelScheduledPersist();
    persistTimerRef.current = setTimeout(() => {
      persistTimerRef.current = null;
      if (
        typeof window !== "undefined" &&
        "requestIdleCallback" in window &&
        document.visibilityState === "visible"
      ) {
        idleHandleRef.current = (
          window as unknown as {
            requestIdleCallback: (
              cb: () => void,
              opts?: { timeout: number }
            ) => number;
          }
        ).requestIdleCallback(
          () => {
            idleHandleRef.current = null;
            flushPersist();
          },
          { timeout: 600 }
        );
      } else {
        flushPersist();
      }
    }, PERSIST_DEBOUNCE_MS);
  }, [cancelScheduledPersist, flushPersist]);

  useEffect(() => {
    let cancelled = false;
    void loadBestSnapshot().then((snap) => {
      if (cancelled) return;
      if (snap) {
        const nextProgress = migrateProgressMap(snap.progress);
        const nextCustomWeakWords = normalizeCustomWeakWords(
          snap.customWeakWords
        );
        const nextSettings = normalizeSettings(snap.settings);
        const nextCursors = normalizeDeckCursors(snap.deckCursor);
        const nextLastActiveDeck = isValidDeckId(snap.lastActiveDeck)
          ? snap.lastActiveDeck
          : null;
        configureSpeechPreferences({
          engine: nextSettings.ttsEngine,
          voice: nextSettings.ttsVoice,
          turkishVoice: nextSettings.ttsTurkishVoice,
        });
        stateRef.current = {
          progress: nextProgress,
          customWeakWords: nextCustomWeakWords,
          settings: nextSettings,
          deckCursor: nextCursors,
          lastActiveDeck: nextLastActiveDeck,
        };
        setProgress(nextProgress);
        setCustomWeakWords(nextCustomWeakWords);
        setSettings(nextSettings);
        setDeckCursorState(nextCursors);
        setLastActiveDeckState(nextLastActiveDeck);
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
        flushPersist();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden" && dirtyRef.current) {
        flushPersist();
      }
    };

    window.addEventListener("pagehide", handlePageHide);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (dirtyRef.current) {
        flushPersist();
      }
    };
  }, [flushPersist]);

  const setStatus = useCallback(
    (
      id: string,
      status: MasteryStatus,
      cursorAdvance?: CursorAdvanceOptions,
      options?: { recordUndo?: boolean }
    ) => {
      const next = applyStatusMutation(
        {
          progress: stateRef.current.progress,
          deckCursor: stateRef.current.deckCursor,
          undoStack: undoRef.current,
        },
        id,
        status,
        cursorAdvance,
        Date.now(),
        options?.recordUndo ?? true
      );

      stateRef.current.progress = next.progress;
      stateRef.current.deckCursor = next.deckCursor;
      undoRef.current = next.undoStack;
      setProgress(next.progress);
      setDeckCursorState(next.deckCursor);
      setUndoStack(next.undoStack);

      if (cursorAdvance && stateRef.current.lastActiveDeck !== cursorAdvance.deckId) {
        stateRef.current.lastActiveDeck = cursorAdvance.deckId;
        setLastActiveDeckState(cursorAdvance.deckId);
      }

      schedulePersist();
    },
    [schedulePersist]
  );

  const setDeckCursor = useCallback(
    (deckId: DeckId, cursor: number) => {
      const safe = Math.max(0, Math.floor(cursor));
      const cursorChanged = stateRef.current.deckCursor[deckId] !== safe;
      const deckChanged = stateRef.current.lastActiveDeck !== deckId;
      if (!cursorChanged && !deckChanged) return;
      if (cursorChanged) {
        const nextCursors: DeckCursorMap = {
          ...stateRef.current.deckCursor,
          [deckId]: safe,
        };
        stateRef.current.deckCursor = nextCursors;
        setDeckCursorState(nextCursors);
      }
      if (deckChanged) {
        stateRef.current.lastActiveDeck = deckId;
        setLastActiveDeckState(deckId);
      }
      schedulePersist();
    },
    [schedulePersist]
  );

  const setLastActiveDeck = useCallback(
    (deckId: DeckId | null) => {
      if (stateRef.current.lastActiveDeck === deckId) return;
      stateRef.current.lastActiveDeck = deckId;
      setLastActiveDeckState(deckId);
      schedulePersist();
    },
    [schedulePersist]
  );

  const undo = useCallback((): UndoEntry | undefined => {
    const { nextState, undone } = applyUndoMutation({
      progress: stateRef.current.progress,
      deckCursor: stateRef.current.deckCursor,
      undoStack: undoRef.current,
    });
    if (!undone) return undefined;

    stateRef.current.progress = nextState.progress;
    stateRef.current.deckCursor = nextState.deckCursor;
    undoRef.current = nextState.undoStack;
    setProgress(nextState.progress);
    setDeckCursorState(nextState.deckCursor);
    setUndoStack(nextState.undoStack);

    schedulePersist();
    return undone;
  }, [schedulePersist]);

  const updateSettings = useCallback(
    (patch: Partial<EnglishSettings>) => {
      const nextSettings = normalizeSettings({
        ...stateRef.current.settings,
        ...patch,
      });
      configureSpeechPreferences({
        engine: nextSettings.ttsEngine,
        voice: nextSettings.ttsVoice,
        turkishVoice: nextSettings.ttsTurkishVoice,
      });
      stateRef.current.settings = nextSettings;
      setSettings(nextSettings);
      schedulePersist();
    },
    [schedulePersist]
  );

  const mergeImportedProgress = useCallback(
    (
      incomingProgress: Record<string, ProgressRecord>,
      incomingSettings?: Partial<EnglishSettings>,
      incomingCursors?: Partial<DeckCursorMap>
    ): { added: number; updated: number } => {
      const { merged, added, updated } = mergeProgressMaps(
        stateRef.current.progress,
        incomingProgress
      );
      stateRef.current.progress = merged;
      setProgress(merged);

      if (incomingSettings) {
        const nextSettings = normalizeSettings({
          ...stateRef.current.settings,
          ...incomingSettings,
        });
        configureSpeechPreferences({
          engine: nextSettings.ttsEngine,
          voice: nextSettings.ttsVoice,
          turkishVoice: nextSettings.ttsTurkishVoice,
        });
        stateRef.current.settings = nextSettings;
        setSettings(nextSettings);
      }

      if (incomingCursors) {
        const nextCursors = { ...stateRef.current.deckCursor };
        for (const deckId of DECK_IDS) {
          const incomingVal = incomingCursors[deckId];
          if (typeof incomingVal === "number" && incomingVal > nextCursors[deckId]) {
            nextCursors[deckId] = Math.floor(incomingVal);
          }
        }
        stateRef.current.deckCursor = nextCursors;
        setDeckCursorState(nextCursors);
      }

      flushPersist();
      return { added, updated };
    },
    [flushPersist]
  );

  const addWeakWordFromLookup = useCallback(
    (
      entry:
        | { kind: "lexicon"; id: string }
        | { kind: "custom"; customWord: CustomWeakWord }
    ) => {
      const now = Date.now();
      const targetId = entry.kind === "lexicon" ? entry.id : entry.customWord.id;
      const prevRec = stateRef.current.progress[targetId];
      const nextProgress: Record<string, ProgressRecord> = {
        ...stateRef.current.progress,
        [targetId]: {
          id: targetId,
          status: "bilmiyorum",
          updatedAt: now,
          ...(prevRec?.note !== undefined ? { note: prevRec.note } : {}),
        },
      };
      stateRef.current.progress = nextProgress;
      setProgress(nextProgress);

      if (entry.kind === "custom") {
        const existing = stateRef.current.customWeakWords[targetId];
        const nextCustom: Record<string, CustomWeakWord> = {
          ...stateRef.current.customWeakWords,
          [targetId]: {
            ...entry.customWord,
            addedAt: existing?.addedAt ?? now,
          },
        };
        stateRef.current.customWeakWords = nextCustom;
        setCustomWeakWords(nextCustom);
      }

      schedulePersist();
    },
    [schedulePersist]
  );

  const removeWeakWordFromLookup = useCallback(
    (id: string) => {
      const nextProgress = { ...stateRef.current.progress };
      if (nextProgress[id]?.status === "bilmiyorum") {
        delete nextProgress[id];
        stateRef.current.progress = nextProgress;
        setProgress(nextProgress);
      }

      if (id in stateRef.current.customWeakWords) {
        const nextCustom = { ...stateRef.current.customWeakWords };
        delete nextCustom[id];
        stateRef.current.customWeakWords = nextCustom;
        setCustomWeakWords(nextCustom);
      }

      schedulePersist();
    },
    [schedulePersist]
  );

  const resetAllProgress = useCallback(() => {
    const emptyCursors = createDefaultDeckCursors();
    stateRef.current.progress = {};
    stateRef.current.customWeakWords = {};
    stateRef.current.deckCursor = emptyCursors;
    stateRef.current.lastActiveDeck = null;
    undoRef.current = [];
    setProgress({});
    setCustomWeakWords({});
    setDeckCursorState(emptyCursors);
    setLastActiveDeckState(null);
    setUndoStack([]);
    flushPersist();
  }, [flushPersist]);

  return useMemo(
    () => ({
      hydrated,
      progress,
      customWeakWords,
      settings,
      deckCursor,
      lastActiveDeck,
      undoStack,
      setStatus,
      addWeakWordFromLookup,
      removeWeakWordFromLookup,
      setDeckCursor,
      setLastActiveDeck,
      undo,
      updateSettings,
      mergeImportedProgress,
      resetAllProgress,
    }),
    [
      hydrated,
      progress,
      customWeakWords,
      settings,
      deckCursor,
      lastActiveDeck,
      undoStack,
      setStatus,
      addWeakWordFromLookup,
      removeWeakWordFromLookup,
      setDeckCursor,
      setLastActiveDeck,
      undo,
      updateSettings,
      mergeImportedProgress,
      resetAllProgress,
    ]
  );
}
