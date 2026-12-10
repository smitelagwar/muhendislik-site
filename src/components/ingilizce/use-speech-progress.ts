"use client";

import { useSyncExternalStore } from "react";
import {
  getSpeechProgressSnapshot,
  subscribeSpeechProgress,
  type SpeakSpeedMode,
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

/**
 * Aktif çevrimdışı seslendirmenin kelime bazlı ilerlemesini abone olarak okur ve
 * yalnızca eşleşen cümle/diyalog bileşenine canlı odak bilgisini döndürür.
 */
export function useSentenceSpeechProgress(params: {
  trackingId?: string;
  text: string;
  enabled: boolean;
}): SentenceSpeechProgressState {
  const snapshot = useSyncExternalStore(
    subscribeSpeechProgress,
    getSpeechProgressSnapshot,
    () => null
  );

  if (!params.enabled || !snapshot) {
    return IDLE_STATE;
  }

  const matched = snapshot.trackingId
    ? Boolean(params.trackingId && snapshot.trackingId === params.trackingId)
    : Boolean(
        params.text &&
          normalizeMatchText(snapshot.text) === normalizeMatchText(params.text)
      );

  if (!matched) {
    return IDLE_STATE;
  }

  const isReading = snapshot.status === "playing";
  const isLoading = snapshot.status === "loading";

  return {
    isReading,
    isLoading,
    activeWordIndex: isReading ? snapshot.activeWordIndex : null,
    totalWords: snapshot.totalWords,
    progress: isReading ? snapshot.progress : 0,
    speedMode: snapshot.speedMode,
  };
}
