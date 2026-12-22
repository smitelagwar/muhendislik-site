import type { RealMediaClip } from "./real-media-types";
import { REAL_MEDIA_CLIPS_CORE } from "./real-media-clips-core";
import { REAL_MEDIA_CLIPS_MOVIES } from "./real-media-clips-movies";
import { REAL_MEDIA_CLIPS_SERIES } from "./real-media-clips-series";
import { REAL_MEDIA_CLIPS_ANIMATIONS } from "./real-media-clips-animations";
import { REAL_MEDIA_CLIPS_EXTRA } from "./real-media-clips-extra";

/**
 * Gerçek İnsan Sesli YouTube Kesitleri Arşivi (108 Sahne: Film, Dizi, Animasyon, Haber, Konuşma).
 *
 * Her video kimliği (youtubeId) canlı YouTube gömülebilirlik kontrolünden geçirilmiştir.
 * Tüm 108 sahnedeki her kelimenin [startSec, endSec] zaman penceresi (wordTimings),
 * gerçek insan sesi dalga formundan akustik zorunlu hizalama ve 10 ms RMS analiziyle
 * milisaniye hassasiyetinde çıkarılmıştır.
 */
export const REAL_MEDIA_CLIPS: readonly RealMediaClip[] = [
  ...REAL_MEDIA_CLIPS_CORE,
  ...REAL_MEDIA_CLIPS_MOVIES,
  ...REAL_MEDIA_CLIPS_SERIES,
  ...REAL_MEDIA_CLIPS_ANIMATIONS,
  ...REAL_MEDIA_CLIPS_EXTRA,
];
