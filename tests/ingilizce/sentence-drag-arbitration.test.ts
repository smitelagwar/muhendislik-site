import test from "node:test";
import assert from "node:assert/strict";
import {
  SLIDE_DRAG_BLOCKED_SELECTOR,
  classifyTouchDragIntent,
  shouldStartSlideDragFromTarget,
  type SlideDragTargetLike,
} from "../../src/lib/ingilizce/sentence-drag-arbitration";

function makeTarget(matchedSelectors: string[]): SlideDragTargetLike {
  return {
    closest(selector: string) {
      const parts = selector
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      return parts.some((part) => matchedSelectors.includes(part)) ? {} : null;
    },
  };
}

test("shouldStartSlideDragFromTarget blocks drag when starting on word tokens or sentence text", () => {
  const blockedTargets: Array<[string, string[]]> = [
    ["English word token", ['[data-word-token="true"]']],
    ["Turkish word token", ['[data-tr-word-token="true"]']],
    ["Range surface", ['[data-range-surface="true"]']],
    ["Sentence paragraph", ['[data-sentence-text="true"]']],
    ["Explicit no-drag region", ['[data-no-slide-drag="true"]']],
    ["Audio or action button", ["button"]],
    ["Anchor link", ["a"]],
    ["Input element", ["input"]],
  ];

  for (const [label, selectors] of blockedTargets) {
    const allowed = shouldStartSlideDragFromTarget(makeTarget(selectors), {
      totalSlides: 3,
      isRangeSelecting: false,
    });
    assert.equal(allowed, false, `${label} must never initiate slide drag`);
  }
});

test("shouldStartSlideDragFromTarget allows drag on empty slide area when multiple slides exist", () => {
  const emptySlideTarget = makeTarget([]);
  assert.equal(
    shouldStartSlideDragFromTarget(emptySlideTarget, {
      totalSlides: 3,
      isRangeSelecting: false,
    }),
    true
  );

  // Single slide should never drag
  assert.equal(
    shouldStartSlideDragFromTarget(emptySlideTarget, {
      totalSlides: 1,
      isRangeSelecting: false,
    }),
    false
  );

  // Active range selection always blocks slide drag even on neutral targets
  assert.equal(
    shouldStartSlideDragFromTarget(emptySlideTarget, {
      totalSlides: 3,
      isRangeSelecting: true,
    }),
    false
  );
});

test("SLIDE_DRAG_BLOCKED_SELECTOR covers all sentence interactive markers", () => {
  assert.ok(SLIDE_DRAG_BLOCKED_SELECTOR.includes('[data-word-token="true"]'));
  assert.ok(
    SLIDE_DRAG_BLOCKED_SELECTOR.includes('[data-tr-word-token="true"]')
  );
  assert.ok(
    SLIDE_DRAG_BLOCKED_SELECTOR.includes('[data-range-surface="true"]')
  );
  assert.ok(
    SLIDE_DRAG_BLOCKED_SELECTOR.includes('[data-sentence-text="true"]')
  );
});

test("classifyTouchDragIntent classifies left/right horizontal drags as horizontal-range", () => {
  // Drag left from "Turkish" toward "The"
  assert.equal(classifyTouchDragIntent(-24, 3), "horizontal-range");
  // Drag right from "Turkish" toward "won"
  assert.equal(classifyTouchDragIntent(22, -4), "horizontal-range");
  // Threshold boundary
  assert.equal(classifyTouchDragIntent(-14, 0), "horizontal-range");
  assert.equal(classifyTouchDragIntent(15, 10), "horizontal-range");
});

test("classifyTouchDragIntent classifies vertical drags as vertical-scroll to preserve native scrolling", () => {
  assert.equal(classifyTouchDragIntent(2, 18), "vertical-scroll");
  assert.equal(classifyTouchDragIntent(-5, -20), "vertical-scroll");
  // Diagonal drag that is too steep to be horizontal selection
  assert.equal(classifyTouchDragIntent(18, 18), "vertical-scroll");
  assert.equal(classifyTouchDragIntent(20, 16), "vertical-scroll");
});

test("classifyTouchDragIntent keeps small finger jitter in pending state for long-press lock", () => {
  assert.equal(classifyTouchDragIntent(0, 0), "pending");
  assert.equal(classifyTouchDragIntent(6, 4), "pending");
  assert.equal(classifyTouchDragIntent(-10, 8), "pending");
});
