import assert from "node:assert/strict";
import test from "node:test";
import {
  computeOverlayGlideSpec,
  computeTabGlideSpec,
  getMobileBottomTabIndex,
  getPrimaryTabIndex,
  isOverlayScreen,
  markTabMounted,
  PRIMARY_TAB_ORDER,
  resolvePrimaryTabFromScreen,
  resolveTabLayerMode,
  resolveTabTransitionDirection,
  TAB_ENTER_DURATION_MS,
  TAB_EXIT_DURATION_MS,
  type PrimaryTabId,
} from "../../src/lib/ingilizce/navigation-motion.ts";

test("PRIMARY_TAB_ORDER matches canonical Anasayfa -> Gramer -> Duy ve Seç -> Sözlük rail", () => {
  assert.deepEqual(PRIMARY_TAB_ORDER, ["home", "grammar", "audio", "list"]);
  assert.equal(getPrimaryTabIndex("home"), 0);
  assert.equal(getPrimaryTabIndex("grammar"), 1);
  assert.equal(getPrimaryTabIndex("audio"), 2);
  assert.equal(getPrimaryTabIndex("list"), 3);

  assert.equal(getMobileBottomTabIndex("cards"), 0);
  assert.equal(getMobileBottomTabIndex("grammar"), 1);
  assert.equal(getMobileBottomTabIndex("audio-quiz"), 2);
  assert.equal(getMobileBottomTabIndex("list"), 3);
  assert.equal(getMobileBottomTabIndex("settings"), 4);
});

test("resolveTabTransitionDirection is spatially truthful for every tab pair", () => {
  // Moving right along the nav rail => +1
  assert.equal(resolveTabTransitionDirection("home", "grammar"), 1);
  assert.equal(resolveTabTransitionDirection("grammar", "audio"), 1);
  assert.equal(resolveTabTransitionDirection("home", "audio"), 1);
  assert.equal(resolveTabTransitionDirection("audio", "list"), 1);
  assert.equal(resolveTabTransitionDirection("home", "list"), 1);

  // Moving left along the nav rail => -1
  assert.equal(resolveTabTransitionDirection("list", "audio"), -1);
  assert.equal(resolveTabTransitionDirection("audio", "grammar"), -1);
  assert.equal(resolveTabTransitionDirection("grammar", "home"), -1);
  assert.equal(resolveTabTransitionDirection("audio", "home"), -1);
  assert.equal(resolveTabTransitionDirection("list", "home"), -1);

  // Same tab => 0 (no redundant motion)
  for (const tab of PRIMARY_TAB_ORDER) {
    assert.equal(resolveTabTransitionDirection(tab, tab), 0);
  }
});

test("resolvePrimaryTabFromScreen and isOverlayScreen classify all routes accurately", () => {
  assert.equal(resolvePrimaryTabFromScreen("decks", "cards"), "home");
  assert.equal(resolvePrimaryTabFromScreen("decks", "audio-quiz"), "audio");
  assert.equal(resolvePrimaryTabFromScreen("grammar", "cards"), "grammar");
  assert.equal(resolvePrimaryTabFromScreen("grammar-lesson", "cards"), "grammar");
  assert.equal(resolvePrimaryTabFromScreen("list", "cards"), "list");
  assert.equal(resolvePrimaryTabFromScreen("study", "cards"), "home");
  assert.equal(resolvePrimaryTabFromScreen("audio-quiz", "audio-quiz"), "audio");

  assert.equal(isOverlayScreen("decks"), false);
  assert.equal(isOverlayScreen("grammar"), false);
  assert.equal(isOverlayScreen("list"), false);
  assert.equal(isOverlayScreen("study"), true);
  assert.equal(isOverlayScreen("audio-quiz"), true);
  assert.equal(isOverlayScreen("grammar-lesson"), true);
});

test("resolveTabLayerMode keeps inactive tabs hidden and prevents overdraw under settled overlays", () => {
  // Resting on home tab
  assert.equal(
    resolveTabLayerMode({
      tab: "home",
      activeTab: "home",
      exitingTab: null,
      overlayActive: false,
      overlayTransitioning: false,
    }),
    "active"
  );
  assert.equal(
    resolveTabLayerMode({
      tab: "grammar",
      activeTab: "home",
      exitingTab: null,
      overlayActive: false,
      overlayTransitioning: false,
    }),
    "hidden"
  );

  // Mid lateral glide: home -> grammar
  assert.equal(
    resolveTabLayerMode({
      tab: "grammar",
      activeTab: "grammar",
      exitingTab: "home",
      overlayActive: false,
      overlayTransitioning: false,
    }),
    "entering"
  );
  assert.equal(
    resolveTabLayerMode({
      tab: "home",
      activeTab: "grammar",
      exitingTab: "home",
      overlayActive: false,
      overlayTransitioning: false,
    }),
    "exiting"
  );
  assert.equal(
    resolveTabLayerMode({
      tab: "list",
      activeTab: "grammar",
      exitingTab: "home",
      overlayActive: false,
      overlayTransitioning: false,
    }),
    "hidden"
  );

  // Settled overlay (StudyScreen active): all primary tabs hidden to eliminate GPU overdraw
  for (const tab of PRIMARY_TAB_ORDER) {
    assert.equal(
      resolveTabLayerMode({
        tab,
        activeTab: "home",
        exitingTab: null,
        overlayActive: true,
        overlayTransitioning: false,
      }),
      "hidden"
    );
  }

  // Overlay actively pushing/popping: active tab stays visible underneath for silky reveal
  assert.equal(
    resolveTabLayerMode({
      tab: "home",
      activeTab: "home",
      exitingTab: null,
      overlayActive: true,
      overlayTransitioning: true,
    }),
    "active"
  );
});

test("computeTabGlideSpec and computeOverlayGlideSpec stay strictly GPU-composited and crisp", () => {
  const enterRight = computeTabGlideSpec("enter", 1, false);
  const exitRight = computeTabGlideSpec("exit", 1, false);
  assert.equal(enterRight.options.duration, TAB_ENTER_DURATION_MS);
  assert.equal(exitRight.options.duration, TAB_EXIT_DURATION_MS);
  assert.equal(enterRight.keyframes[0].transform, "translate3d(24px, 0, 0)");
  assert.equal(enterRight.keyframes[1].transform, "translate3d(0, 0, 0)");
  assert.equal(exitRight.keyframes[1].transform, "translate3d(-14px, 0, 0)");

  // Reverse direction flips signs symmetrically
  const enterLeft = computeTabGlideSpec("enter", -1, false);
  const exitLeft = computeTabGlideSpec("exit", -1, false);
  assert.equal(enterLeft.keyframes[0].transform, "translate3d(-24px, 0, 0)");
  assert.equal(exitLeft.keyframes[1].transform, "translate3d(14px, 0, 0)");

  // Reduced motion removes spatial translation cleanly
  const reduced = computeTabGlideSpec("enter", 1, true);
  assert.equal(reduced.keyframes[0].transform, "translate3d(0, 0, 0)");
  assert.equal(reduced.keyframes[0].opacity, 0);
  assert.equal(reduced.keyframes[1].opacity, 1);

  // Overlay push/pop symmetry
  const pushIn = computeOverlayGlideSpec("push-enter", false);
  const popOut = computeOverlayGlideSpec("pop-exit", false);
  assert.equal(pushIn.keyframes[0].transform, "translate3d(32px, 0, 0)");
  assert.equal(popOut.keyframes[1].transform, "translate3d(32px, 0, 0)");

  const pushUnder = computeOverlayGlideSpec("push-underlay", false);
  const popUnder = computeOverlayGlideSpec("pop-underlay", false);
  assert.equal(pushUnder.keyframes[1].transform, "translate3d(-14px, 0, 0)");
  assert.equal(popUnder.keyframes[0].transform, "translate3d(-14px, 0, 0)");
});

test("markTabMounted preserves referential identity when tab is already mounted", () => {
  const initial: Record<PrimaryTabId, boolean> = {
    home: true,
    grammar: false,
    audio: false,
    list: false,
  };
  assert.equal(markTabMounted(initial, "home"), initial);
  const next = markTabMounted(initial, "grammar");
  assert.notEqual(next, initial);
  assert.deepEqual(next, {
    home: true,
    grammar: true,
    audio: false,
    list: false,
  });
  assert.equal(markTabMounted(next, "grammar"), next);
});
