"use client";

import { useCallback, useRef, useSyncExternalStore } from "react";
import {
  getSpeechProgressSnapshot,
  subscribeSpeechProgress,
  type SpeakSpeedMode,
  type SpeechProgressSnapshot,
} from "@/lib/ingilizce/speech";

function normalizeMatchText(text: string): string {
  return text.replace(/\s+/g, " ").trim().toLowerCase();
}

export interface SentenceSpeechProgressState {
  isReading: boolean;
  isLoading: boolean;
  activeWordIndex: number | null;
  totalWords: number;
  progress: number;
  speedMode: SpeakSpeedMode;
}

const IDLE_STATE: SentenceSpeechProgressState = {
  isReading: false,
  isLoading: false,
  activeWordIndex: null,
  totalWords: 0,
  progress: 0,
  speedMode: "normal",
};

export function doesSnapshotMatchSentence(
  snapshot: SpeechProgressSnapshot | null,
  trackingId: string | undefined,
  normalizedText: string
): boolean {
  if (!snapshot) return false;
  if (snapshot.trackingId) {
    return Boolean(trackingId && snapshot.trackingId === trackingId);
  }
  return Boolean(
    normalizedText && normalizeMatchText(snapshot.text) === normalizedText
  );
}

/**
 * Aktif çevrimdışı seslendirmenin kelime bazlı ilerlemesini kapsam-bazlı (scoped)
 * olarak dinler: ekranda 15+ cümle satırı açık olsa bile yalnızca aktif olarak
 * okunan tek cümle yeniden render edilir; diğer satırlar 0 render maliyetiyle kalır.
 */
export function useSentenceSpeechProgress(params: {
  trackingId?: string;
  text: string;
  enabled: boolean;
}): SentenceSpeechProgressState {
  const { trackingId, text, enabled } = params;
  const normalizedText = enabled && text ? normalizeMatchText(text) : "";

  const cacheRef = useRef<{
    matched: boolean;
    state: SentenceSpeechProgressState;
  }>({
    matched: false,
    state: IDLE_STATE,
  });

  const subscribeScoped = useCallback(
    (onStoreChange: () => void) => {
      if (!enabled) return () => {};
      return subscribeSpeechProgress((next) => {
        const nextMatched = doesSnapshotMatchSentence(
          next,
          trackingId,
          normalizedText
        );
        // Sadece bu cümle aktifse veya aktiflikten yeni çıktıysa React'i uyandır
        if (nextMatched || cacheRef.current.matched) {
          onStoreChange();
        }
      });
    },
    [enabled, trackingId, normalizedText]
  );

  const getScopedSnapshot = useCallback((): SentenceSpeechProgressState => {
    if (!enabled) {
      cacheRef.current.matched = false;
      cacheRef.current.state = IDLE_STATE;
      return IDLE_STATE;
    }

    const snap = getSpeechProgressSnapshot();
    const matched = doesSnapshotMatchSentence(snap, trackingId, normalizedText);
    if (!matched || !snap) {
      cacheRef.current.matched = false;
      cacheRef.current.state = IDLE_STATE;
      return IDLE_STATE;
    }

    const isReading = snap.status === "playing";
    const isLoading = snap.status === "loading";
    const nextActiveWordIndex = isReading ? snap.activeWordIndex : null;
    const nextProgress = isReading ? Math.round(snap.progress * 100) / 100 : 0;
    const prev = cacheRef.current.state;

    cacheRef.current.matched = true;

    if (
      prev !== IDLE_STATE &&
      prev.isReading === isReading &&
      prev.isLoading === isLoading &&
      prev.activeWordIndex === nextActiveWordIndex &&
      prev.totalWords === snap.totalWords &&
      prev.progress === nextProgress &&
      prev.speedMode === snap.speedMode
    ) {
      return prev;
    }

    const nextState: SentenceSpeechProgressState = {
      isReading,
      isLoading,
      activeWordIndex: nextActiveWordIndex,
      totalWords: snap.totalWords,
      progress: nextProgress,
      speedMode: snap.speedMode,
    };
    cacheRef.current.state = nextState;
    return nextState;
  }, [enabled, trackingId, normalizedText]);

  return useSyncExternalStore(
    subscribeScoped,
    getScopedSnapshot,
    () => IDLE_STATE
  );
}
