import type {
  MasteryStatus,
  ProgressRecord,
  SrsRating,
  SrsState,
} from "./types";

export const DAY_MS = 86_400_000;

const AGAIN_INTERVAL_DAYS = 0.007; // ~10 minutes
const MAX_STABILITY_DAYS = 3650;
const LEECH_LAPSE_THRESHOLD = 4;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Seeds or updates SRS scheduling metadata from a manual mastery triage status.
 * Only weak statuses ("bilmiyorum", "emin-degilim") enter the active due queue.
 */
export function seedSrsFromStatus(
  status: MasteryStatus,
  existing?: SrsState,
  now = Date.now()
): SrsState | undefined {
  if (status === "bilmiyorum") {
    return {
      due: now,
      stability: 0.5,
      difficulty: 6.5,
      lapses: (existing?.lapses ?? 0) + (existing ? 1 : 0),
      reps: existing?.reps ?? 0,
      lastReview: now,
    };
  }

  if (status === "emin-degilim") {
    return {
      due: now + DAY_MS,
      stability: 1.5,
      difficulty: 5.5,
      lapses: existing?.lapses ?? 0,
      reps: Math.max(1, existing?.reps ?? 0),
      lastReview: now,
    };
  }

  return existing ? { ...existing } : undefined;
}

/**
 * Formats an interval in fractional days into a compact Turkish label.
 */
export function formatIntervalLabel(days: number): string {
  if (!Number.isFinite(days) || days < 0.04) {
    return "10 dk";
  }
  if (days < 1) {
    return `${Math.max(1, Math.round(days * 24))} sa`;
  }
  if (days < 30) {
    return `${Math.round(days)} gün`;
  }
  if (days < 365) {
    return `${(days / 30).toFixed(1).replace(/\.0$/, "")} ay`;
  }
  return `${(days / 365).toFixed(1).replace(/\.0$/, "")} yıl`;
}

/**
 * Pure deterministic FSRS-inspired review transition.
 * Ratings:
 *  1 = Tekrar (Again)
 *  2 = Zor (Hard)
 *  3 = İyi (Good)
 *  4 = Kolay (Easy)
 */
export function reviewSrsCard(
  card: SrsState | undefined,
  rating: SrsRating,
  now = Date.now()
): { srs: SrsState; nextStatus: MasteryStatus } {
  const prevStability = card?.stability ?? 1;
  const prevDifficulty = card?.difficulty ?? 5.5;
  const prevReps = card?.reps ?? 0;
  const prevLapses = card?.lapses ?? 0;

  if (rating === 1) {
    const nextStability = round2(clamp(prevStability * 0.5, 0.4, 1));
    const nextDifficulty = round2(clamp(prevDifficulty + 0.8, 1, 10));
    return {
      srs: {
        due: Math.round(now + AGAIN_INTERVAL_DAYS * DAY_MS),
        stability: nextStability,
        difficulty: nextDifficulty,
        reps: 0,
        lapses: prevLapses + 1,
        lastReview: now,
      },
      nextStatus: "bilmiyorum",
    };
  }

  if (rating === 2) {
    const nextStability = round2(
      clamp(Math.max(1, prevStability * 1.2), 1, MAX_STABILITY_DAYS)
    );
    const nextDifficulty = round2(clamp(prevDifficulty + 0.3, 1, 10));
    return {
      srs: {
        due: Math.round(now + nextStability * DAY_MS),
        stability: nextStability,
        difficulty: nextDifficulty,
        reps: prevReps + 1,
        lapses: prevLapses,
        lastReview: now,
      },
      nextStatus: "emin-degilim",
    };
  }

  if (rating === 3) {
    const growth =
      prevReps === 0
        ? 2
        : Math.max(2, prevStability * (2.2 - prevDifficulty * 0.08));
    const nextStability = round2(clamp(growth, 2, MAX_STABILITY_DAYS));
    const nextDifficulty = round2(clamp(prevDifficulty - 0.15, 1, 10));
    const nextReps = prevReps + 1;
    return {
      srs: {
        due: Math.round(now + nextStability * DAY_MS),
        stability: nextStability,
        difficulty: nextDifficulty,
        reps: nextReps,
        lapses: prevLapses,
        lastReview: now,
      },
      nextStatus: nextReps >= 2 ? "biliyorum" : "emin-degilim",
    };
  }

  // rating === 4 (Kolay)
  const easyGrowth =
    prevReps === 0
      ? 5
      : Math.max(4, prevStability * (3.1 - prevDifficulty * 0.08));
  const nextStability = round2(clamp(easyGrowth, 4, MAX_STABILITY_DAYS));
  const nextDifficulty = round2(clamp(prevDifficulty - 0.5, 1, 10));
  return {
    srs: {
      due: Math.round(now + nextStability * DAY_MS),
      stability: nextStability,
      difficulty: nextDifficulty,
      reps: prevReps + 1,
      lapses: prevLapses,
      lastReview: now,
    },
    nextStatus: "biliyorum",
  };
}

/**
 * Computes preview intervals and Turkish labels for all 4 SRS ratings.
 */
export function previewIntervals(
  card: SrsState | undefined,
  now = Date.now()
): Record<SrsRating, { days: number; label: string }> {
  const build = (rating: SrsRating) => {
    const { srs } = reviewSrsCard(card, rating, now);
    const days = Math.round(((srs.due - now) / DAY_MS) * 1000) / 1000;
    return {
      days,
      label: formatIntervalLabel(days),
    };
  };

  return {
    1: build(1),
    2: build(2),
    3: build(3),
    4: build(4),
  };
}

export function isWeakItem(rec: ProgressRecord | undefined): boolean {
  return rec?.status === "bilmiyorum" || rec?.status === "emin-degilim";
}

export function isDueForReview(
  rec: ProgressRecord | undefined,
  now = Date.now()
): boolean {
  if (!rec || !isWeakItem(rec)) {
    return false;
  }
  if (!rec.srs) {
    return true;
  }
  return rec.srs.due <= now;
}

export function isLeech(rec: ProgressRecord | undefined): boolean {
  return (rec?.srs?.lapses ?? 0) >= LEECH_LAPSE_THRESHOLD;
}
