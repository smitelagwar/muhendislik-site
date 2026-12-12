import { TRACK_META } from "./lexicon-loader";
import {
  LEXICON_TRACKS,
  type LexiconTrack,
  type MasteryStatus,
} from "./types";

/**
 * Minimum horizontal displacement (px) before a touch gesture on a dictionary
 * row locks into horizontal swipe-to-mark rather than vertical scrolling.
 */
export const ROW_SWIPE_ACTIVATION_DX = 10;

/**
 * Horizontal displacement threshold (px) past which releasing the row commits
 * the mark action ("biliyorum" on right pull, "bilmiyorum" on left pull).
 */
export const ROW_SWIPE_COMMIT_DX = 76;

/**
 * Maximum damped visual translation (px) allowed while pulling a row so the
 * card never detaches awkwardly from its slot.
 */
export const ROW_SWIPE_MAX_DX = 104;

/**
 * Minimum horizontal flick velocity (px/ms) that commits the mark even when
 * the finger travelled less than ROW_SWIPE_COMMIT_DX (provided |dx| >= 34px).
 */
export const ROW_SWIPE_COMMIT_VELOCITY = 0.42;

export const ROW_SWIPE_VELOCITY_MIN_DX = 34;

export type RowSwipeMarkAction = Extract<
  MasteryStatus,
  "biliyorum" | "bilmiyorum"
>;

export interface RowSwipeMoveInput {
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  /** True once the gesture has already locked into horizontal row swipe. */
  locked?: boolean;
}

export interface RowSwipeMoveResult {
  /** True when horizontal swipe is actively engaged. */
  active: boolean;
  /** True when vertical movement dominated before locking, so ignore gesture. */
  cancelled: boolean;
  /** 1 = right pull ("biliyorum"), -1 = left pull ("bilmiyorum"), 0 = idle. */
  direction: -1 | 0 | 1;
  /** Damped horizontal offset in pixels, clamped to [-ROW_SWIPE_MAX_DX, ROW_SWIPE_MAX_DX]. */
  offsetX: number;
  /** 0..1 progress toward commit threshold. */
  progress: number;
  /** True once offsetX has crossed the commit threshold. */
  ready: boolean;
}

/**
 * Evaluates a touchmove frame on a dictionary row so horizontal swipe-to-mark
 * never interferes with vertical virtual-list scrolling.
 */
export function evaluateRowSwipeMove(
  input: RowSwipeMoveInput
): RowSwipeMoveResult {
  const dx = input.currentX - input.startX;
  const dy = input.currentY - input.startY;
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);

  if (!input.locked) {
    // Wait until the pointer travels past the deadzone.
    if (absX < ROW_SWIPE_ACTIVATION_DX && absY < ROW_SWIPE_ACTIVATION_DX) {
      return {
        active: false,
        cancelled: false,
        direction: 0,
        offsetX: 0,
        progress: 0,
        ready: false,
      };
    }

    // Cancel immediately if vertical intent dominates (protects vertical scrolling).
    if (absY >= absX * 0.85) {
      return {
        active: false,
        cancelled: true,
        direction: 0,
        offsetX: 0,
        progress: 0,
        ready: false,
      };
    }
  }

  const direction: -1 | 0 | 1 = dx > 0 ? 1 : dx < 0 ? -1 : 0;

  // Apply gentle rubber-band resistance beyond ROW_SWIPE_COMMIT_DX.
  let visualAbs = absX;
  if (absX > ROW_SWIPE_COMMIT_DX) {
    const excess = absX - ROW_SWIPE_COMMIT_DX;
    visualAbs = ROW_SWIPE_COMMIT_DX + excess * 0.35;
  }
  const clampedAbs = Math.min(ROW_SWIPE_MAX_DX, visualAbs);
  const offsetX = direction * Math.round(clampedAbs * 10) / 10;
  const progress = Math.min(1, absX / ROW_SWIPE_COMMIT_DX);
  const ready = absX >= ROW_SWIPE_COMMIT_DX;

  return {
    active: true,
    cancelled: false,
    direction,
    offsetX,
    progress,
    ready,
  };
}

export interface RowSwipeCommitInput {
  /** Signed horizontal displacement (currentX - startX) in pixels. */
  dx: number;
  /** Signed horizontal release velocity in px/ms. */
  velocityX: number;
}

/**
 * Determines whether releasing a swiped dictionary row should commit a mark.
 * Right swipe (+dx) -> "biliyorum" (known).
 * Left swipe (-dx)  -> "bilmiyorum" (unknown).
 */
export function shouldCommitRowSwipe(
  input: RowSwipeCommitInput
): RowSwipeMarkAction | null {
  const { dx, velocityX } = input;
  const absX = Math.abs(dx);
  const absVel = Math.abs(velocityX);

  const passedDistance = absX >= ROW_SWIPE_COMMIT_DX;
  const passedVelocity =
    absX >= ROW_SWIPE_VELOCITY_MIN_DX &&
    absVel >= ROW_SWIPE_COMMIT_VELOCITY &&
    Math.sign(dx) === Math.sign(velocityX);

  if (!passedDistance && !passedVelocity) {
    return null;
  }

  return dx > 0 ? "biliyorum" : "bilmiyorum";
}

export type WordListStatusFilter = "ALL" | MasteryStatus;

export interface WordListStatusChip {
  value: WordListStatusFilter;
  label: string;
  ariaLabel: string;
}

export const WORD_LIST_STATUS_CHIPS: readonly WordListStatusChip[] = [
  { value: "ALL", label: "Tümü", ariaLabel: "Tüm durumlar" },
  { value: "bilmiyorum", label: "Bilmiyorum", ariaLabel: "Bilmediğim kelimeler" },
  { value: "biliyorum", label: "Biliyorum", ariaLabel: "Bildiğim kelimeler" },
  { value: "none", label: "Bakılmadı", ariaLabel: "Henüz bakılmamış kelimeler" },
];

export type WordListDeckFilter = "ALL" | LexiconTrack;

export interface WordListDeckChip {
  value: WordListDeckFilter;
  shortLabel: string;
  ariaLabel: string;
}

export const WORD_LIST_DECK_CHIPS: readonly WordListDeckChip[] = [
  { value: "ALL", shortLabel: "Tümü", ariaLabel: "Tüm desteler" },
  ...LEXICON_TRACKS.map((track) => ({
    value: track as WordListDeckFilter,
    shortLabel: TRACK_META[track].shortLabel,
    ariaLabel: `${TRACK_META[track].shortLabel} — ${TRACK_META[track].label}`,
  })),
];
