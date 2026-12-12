"use client";

import { useEffect, useRef } from "react";
import type { LexiconItem } from "./types";

interface WakeLockSentinelLike {
  release: () => Promise<void>;
}

interface WakeLockLike {
  request: (type: "screen") => Promise<WakeLockSentinelLike>;
}

export interface StudyMediaMetadataData {
  title: string;
  artist: string;
  album: string;
  artwork: Array<{ src: string; sizes: string; type: string }>;
}

export function isWakeLockSupported(
  nav: unknown = typeof navigator !== "undefined" ? navigator : undefined
): boolean {
  if (!nav || typeof nav !== "object") return false;
  const wakeLock = (nav as { wakeLock?: WakeLockLike }).wakeLock;
  return Boolean(wakeLock && typeof wakeLock.request === "function");
}

export function isMediaSessionSupported(
  nav: unknown = typeof navigator !== "undefined" ? navigator : undefined
): boolean {
  if (!nav || typeof nav !== "object") return false;
  return Boolean((nav as { mediaSession?: unknown }).mediaSession);
}

/**
 * Ekran uykusunun hangi aktif çalışma durumlarında engelleneceğini saf biçimde belirler.
 */
export function shouldKeepScreenAwake(params: {
  listeningActive?: boolean;
  audioQuizActive?: boolean;
}): boolean {
  return Boolean(params.listeningActive || params.audioQuizActive);
}

/**
 * Kulaklık, araç ekranı ve kilit ekranı medya kontrolü için gösterilecek kart bilgisini üretir.
 */
export function buildStudyMediaMetadata(params: {
  item: Pick<LexiconItem, "w" | "tr" | "t">;
  deckLabel: string;
  direction?: "en-tr" | "tr-en";
}): StudyMediaMetadataData {
  const isReverse = params.direction === "tr-en";
  const primary = isReverse ? params.item.tr : params.item.w;
  const secondary = isReverse ? params.item.w : params.item.tr;
  return {
    title: primary.trim() || params.item.w,
    artist: secondary.trim() || "İngilizce",
    album: `İngilizce · ${params.deckLabel}`,
    artwork: [
      { src: "/pwa-192x192.png", sizes: "192x192", type: "image/png" },
      { src: "/pwa-512x512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}

/**
 * W3C Screen Wake Lock API kancası.
 * `active` true iken ekranın uykuya geçmesini engeller; sekme tekrar görünür olduğunda
 * kilidi otomatik yeniler; bileşen ayrıldığında veya duraklatıldığında serbest bırakır.
 */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || typeof navigator === "undefined") return;
    let alive = true;
    let sentinel: WakeLockSentinelLike | null = null;
    const wakeLock = (navigator as unknown as { wakeLock?: WakeLockLike })
      .wakeLock;

    const acquire = () => {
      if (!wakeLock || typeof wakeLock.request !== "function") return;
      void wakeLock
        .request("screen")
        .then((lock) => {
          if (!alive) {
            void lock.release().catch(() => {});
          } else {
            sentinel = lock;
          }
        })
        .catch(() => {
          // Pil tasarrufu, arka plan veya desteklemeyen tarayıcılarda sessiz geçilir.
        });
    };

    acquire();

    const onVisibility = () => {
      if (document.visibilityState === "visible" && alive) {
        acquire();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      alive = false;
      document.removeEventListener("visibilitychange", onVisibility);
      if (sentinel) {
        void sentinel.release().catch(() => {});
        sentinel = null;
      }
    };
  }, [active]);
}

export interface UseStudyMediaSessionOptions {
  /** Dinleme modu özelliği bu oturumda etkin ve kart mevcut */
  enabled: boolean;
  /** Şu an aktif olarak seslendiriliyor mu */
  playing: boolean;
  item: LexiconItem | null;
  deckLabel: string;
  direction?: "en-tr" | "tr-en";
  onPlay: () => void;
  onPause: () => void;
  onNext?: () => void;
  onPrevious?: () => void;
  onStop?: () => void;
}

/**
 * Media Session API entegrasyonu:
 * Bluetooth kulaklık, kilit ekranı ve araç içi kontrollerle Dinleme Modunu yönetir.
 */
export function useStudyMediaSession({
  enabled,
  playing,
  item,
  deckLabel,
  direction = "en-tr",
  onPlay,
  onPause,
  onNext,
  onPrevious,
  onStop,
}: UseStudyMediaSessionOptions): void {
  const callbacksRef = useRef({
    onPlay,
    onPause,
    onNext,
    onPrevious,
    onStop,
  });

  useEffect(() => {
    callbacksRef.current = {
      onPlay,
      onPause,
      onNext,
      onPrevious,
      onStop,
    };
  }, [onNext, onPause, onPlay, onPrevious, onStop]);

  // Metadata ve oynatma durumunu güncelle
  useEffect(() => {
    if (!isMediaSessionSupported()) return;
    const ms = navigator.mediaSession;

    if (!enabled || !item) {
      ms.playbackState = "none";
      return;
    }

    if (typeof MediaMetadata !== "undefined") {
      try {
        const data = buildStudyMediaMetadata({ item, deckLabel, direction });
        ms.metadata = new MediaMetadata(data);
      } catch {
        // Bazı gömülü WebView ortamlarında MediaMetadata kurucusu kısıtlı olabilir.
      }
    }
    ms.playbackState = playing ? "playing" : "paused";
  }, [deckLabel, direction, enabled, item, playing]);

  // Donanım / kilit ekranı eylem işleyicilerini bağla
  useEffect(() => {
    if (!enabled || !isMediaSessionSupported()) return;
    const ms = navigator.mediaSession;

    const setHandler = (
      action: MediaSessionAction,
      handler: MediaSessionActionHandler | null
    ) => {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        // Tarayıcının desteklemediği aksiyonlar sessizce atlanır.
      }
    };

    setHandler("play", () => callbacksRef.current.onPlay());
    setHandler("pause", () => callbacksRef.current.onPause());
    setHandler("nexttrack", () => callbacksRef.current.onNext?.());
    setHandler("previoustrack", () => callbacksRef.current.onPrevious?.());
    setHandler("stop", () => {
      if (callbacksRef.current.onStop) {
        callbacksRef.current.onStop();
      } else {
        callbacksRef.current.onPause();
      }
    });

    return () => {
      setHandler("play", null);
      setHandler("pause", null);
      setHandler("nexttrack", null);
      setHandler("previoustrack", null);
      setHandler("stop", null);
      ms.playbackState = "none";
    };
  }, [enabled]);
}
