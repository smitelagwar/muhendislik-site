import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { REAL_MEDIA_CLIPS } from "../../src/lib/ingilizce/real-media-clips";
import {
  REAL_MEDIA_CLIP_COUNT,
  REAL_MEDIA_CLIP_IDS,
} from "../../src/lib/ingilizce/real-media-meta";
import { analyzeSentenceChunks } from "../../src/lib/ingilizce/phrase-chunks";
import { lookupEnglishWord } from "../../src/lib/ingilizce/word-lookup";
import {
  buildDiscoveryCatalogOrder,
  buildYoutubeEmbedUrl,
  clampClipTime,
  computeClipDuration,
  computeClipProgressRatio,
  computeFullscreenOverscanPx,
  computeFullscreenVideoScale,
  computeRealMediaStats,
  computeWordTimings,
  countRealMediaByCategory,
  countRealMediaByLevel,
  createEmptyRealMediaProgress,
  createMediaSyncClock,
  DEFAULT_YT_LEAD_COMP_SEC,
  evaluateLockedSegmentLoop,
  extractYoutubeVideoId,
  filterRealMediaCatalog,
  filterRealMediaClips,
  findActiveSegmentAndWord,
  findActiveSegmentIndex,
  findActiveWordIndex,
  findActiveWordState,
  formatMediaTimestamp,
  formatRealMediaCardTitle,
  getWordSeekTime,
  getYoutubePosterUrl,
  getYoutubeThumbnailUrl,
  hasReachedClipEnd,
  ingestYoutubeClockSample,
  isPortraitViewport,
  isShortLandscapeViewport,
  isValidYoutubeVideoId,
  mapSegmentWordIndexToLookupIndex,
  normalizeRealMediaSearchText,
  pauseMediaSyncClock,
  resolveFullscreenEscapeAction,
  resolveFullscreenHudVisible,
  resolveNextPlayerStatusAfterSeek,
  resolveSubtitleWordVisualState,
  resolveTtsJumpSegmentIndex,
  resolveVideoOverlayMode,
  sampleMediaSyncClock,
  seekMediaSyncClock,
  shouldAcceptPolledTime,
  shouldSeekYoutubeOnResume,
  shouldShowFullscreenCaption,
  shouldShowPortraitVideoFullscreenButton,
  tokenizeSegmentWords,
} from "../../src/lib/ingilizce/real-media-engine";
import {
  describeYoutubeErrorCode,
  mapYoutubeStateToStatus,
} from "../../src/lib/ingilizce/youtube-audio-player";

test("REAL_MEDIA_CLIPS has 108 verified YouTube clips with exact aligned startSec, monotonic timestamps, and complete TR/EN transcripts", () => {
  assert.equal(REAL_MEDIA_CLIPS.length, 108);
  assert.equal(REAL_MEDIA_CLIP_COUNT, 108);
  assert.deepEqual(
    [...REAL_MEDIA_CLIP_IDS],
    REAL_MEDIA_CLIPS.map((c) => c.id)
  );

  const ids = new Set<string>();
  const ytIds = new Set<string>();
  const segIds = new Set<string>();

  for (const clip of REAL_MEDIA_CLIPS) {
    assert.ok(!ids.has(clip.id), `duplicate clip id: ${clip.id}`);
    ids.add(clip.id);

    assert.ok(!ytIds.has(clip.youtubeId), `duplicate youtubeId: ${clip.youtubeId}`);
    ytIds.add(clip.youtubeId);

    assert.ok(
      isValidYoutubeVideoId(clip.youtubeId),
      `invalid youtubeId on ${clip.id}: ${clip.youtubeId}`
    );
    assert.ok(clip.titleTr.trim().length > 4);
    assert.ok(clip.titleEn.trim().length > 4);
    assert.ok(clip.sourceName.trim().length > 2);
    assert.ok(clip.clipEndSec > clip.clipStartSec);
    assert.ok(clip.segments.length >= 5, `${clip.id} needs >= 5 segments`);
    assert.ok(clip.keyExpressions.length >= 3);

    // İlk cümle kesit başlangıcıyla birebir hizalı olmalı (açılışta activeSegmentIdx === 0)
    assert.ok(
      Math.abs(clip.segments[0].startSec - clip.clipStartSec) <= 0.1,
      `${clip.id} segments[0].startSec (${clip.segments[0].startSec}) must match clipStartSec (${clip.clipStartSec})`
    );
    assert.equal(
      findActiveSegmentIndex(clip.segments, clip.clipStartSec),
      0,
      `${clip.id} must resolve segment 0 at clipStartSec`
    );

    let prevEnd = clip.clipStartSec;
    for (const seg of clip.segments) {
      assert.ok(!segIds.has(seg.id), `duplicate segment id: ${seg.id}`);
      segIds.add(seg.id);

      assert.ok(seg.en.trim().length >= 2, `too short EN on ${seg.id}`);
      assert.ok(seg.tr.trim().length >= 2, `too short TR on ${seg.id}`);
      assert.ok(
        seg.startSec >= clip.clipStartSec - 0.01,
        `${seg.id} starts before clipStartSec`
      );
      assert.ok(
        seg.endSec <= clip.clipEndSec + 0.01,
        `${seg.id} ends after clipEndSec`
      );
      assert.ok(
        seg.endSec > seg.startSec,
        `${seg.id} endSec must exceed startSec`
      );
      assert.ok(
        seg.startSec >= prevEnd - 0.01,
        `${seg.id} overlaps previous segment`
      );
      prevEnd = seg.endSec;
    }
  }

  const counts = countRealMediaByCategory(REAL_MEDIA_CLIPS);
  assert.equal(counts.movie, 36, "expected 36 movie clips");
  assert.equal(counts.series, 29, "expected 29 series clips");
  assert.equal(counts.animation, 32, "expected 32 animation clips");
  assert.equal(counts.news, 4, "expected 4 news clips");
  assert.equal(counts.talk, 7, "expected 7 talk clips");
});

test("findActiveSegmentIndex resolves timestamps cleanly across boundaries and short pauses", () => {
  const segs = [
    { startSec: 10, endSec: 15 },
    { startSec: 15.5, endSec: 22 },
    { startSec: 22, endSec: 30 },
  ];

  assert.equal(findActiveSegmentIndex(segs, 5), -1);
  assert.equal(findActiveSegmentIndex(segs, 10), 0);
  assert.equal(findActiveSegmentIndex(segs, 14.9), 0);
  // Short gap between segment 0 and 1 keeps segment 0 steady
  assert.equal(findActiveSegmentIndex(segs, 15.2), 0);
  assert.equal(findActiveSegmentIndex(segs, 15.5), 1);
  assert.equal(findActiveSegmentIndex(segs, 25.4), 2);
  assert.equal(findActiveSegmentIndex(segs, 31), 2);
});

test("shouldAcceptPolledTime blocks stale snap-back, cold 0s spikes, and clip transitions", () => {
  // Transitioning clips always reject polled time
  assert.equal(
    shouldAcceptPolledTime({
      rawSec: 30,
      clipStartSec: 27.03,
      clipEndSec: 81.28,
      nowMs: 1000,
      seekGuardUntilMs: 0,
      seekTargetSec: null,
      isTransitioning: true,
    }),
    false
  );

  // Cold YouTube 0.0s spike on a clip starting at 27.03s must be rejected
  assert.equal(
    shouldAcceptPolledTime({
      rawSec: 0,
      clipStartSec: 27.03,
      clipEndSec: 81.28,
      nowMs: 1000,
      seekGuardUntilMs: 0,
      seekTargetSec: null,
      isTransitioning: false,
    }),
    false
  );

  // During seek guard, stale pre-seek timestamp (30s) is rejected while target is 55s
  assert.equal(
    shouldAcceptPolledTime({
      rawSec: 30,
      clipStartSec: 27.03,
      clipEndSec: 81.28,
      nowMs: 1000,
      seekGuardUntilMs: 1750,
      seekTargetSec: 55,
      isTransitioning: false,
    }),
    false
  );

  // Once YouTube settles near target (55.4s), accept immediately even inside guard window
  assert.equal(
    shouldAcceptPolledTime({
      rawSec: 55.4,
      clipStartSec: 27.03,
      clipEndSec: 81.28,
      nowMs: 1200,
      seekGuardUntilMs: 1750,
      seekTargetSec: 55,
      isTransitioning: false,
    }),
    true
  );

  // Clip starting at 0s accepts 0.2s cleanly
  assert.equal(
    shouldAcceptPolledTime({
      rawSec: 0.2,
      clipStartSec: 0,
      clipEndSec: 46,
      nowMs: 1000,
      seekGuardUntilMs: 0,
      seekTargetSec: null,
      isTransitioning: false,
    }),
    true
  );
});

test("evaluateLockedSegmentLoop keeps locked sentence repeating even if poller slightly overshoots endSec", () => {
  const segs = [
    { startSec: 27.03, endSec: 32.13 },
    { startSec: 35.69, endSec: 45.57 },
  ];

  // Mid-sentence: do not loop
  assert.equal(
    evaluateLockedSegmentLoop({
      segments: segs,
      lockedSegmentIdx: 0,
      adjustedSec: 29.5,
      syncOffsetSec: 0,
    }),
    null
  );

  // Near end of locked segment 0 -> loops back to 27.03
  assert.equal(
    evaluateLockedSegmentLoop({
      segments: segs,
      lockedSegmentIdx: 0,
      adjustedSec: 32.05,
      syncOffsetSec: 0,
    }),
    27.03
  );

  // Even if poller overshot into gap/segment 1 (36.0s), locked segment 0 STILL loops back to 27.03!
  assert.equal(
    evaluateLockedSegmentLoop({
      segments: segs,
      lockedSegmentIdx: 0,
      adjustedSec: 36.0,
      syncOffsetSec: 0,
    }),
    27.03
  );
});

test("hasReachedClipEnd prevents cross-clip stale end race and detects real clip endings", () => {
  assert.equal(
    hasReachedClipEnd({
      rawSec: 50,
      clipStartSec: 27.03,
      clipEndSec: 81.28,
      lastAcceptedSec: 49.5,
    }),
    false
  );
  assert.equal(
    hasReachedClipEnd({
      rawSec: 81.25,
      clipStartSec: 27.03,
      clipEndSec: 81.28,
      lastAcceptedSec: 81.0,
    }),
    true
  );
  // If lastAcceptedSec was never inside clip range (e.g. cold jump), don't falsely end
  assert.equal(
    hasReachedClipEnd({
      rawSec: 81.3,
      clipStartSec: 27.03,
      clipEndSec: 81.28,
      lastAcceptedSec: 0,
    }),
    false
  );
});

test("buildYoutubeEmbedUrl constructs chromeless enablejsapi embed URL with zero native controls", () => {
  const url = buildYoutubeEmbedUrl(
    "UF8uR6Z6KLc",
    27.03,
    "https://muhendislik-site.vercel.app"
  );
  assert.ok(url.startsWith("https://www.youtube.com/embed/UF8uR6Z6KLc?"));
  assert.ok(url.includes("enablejsapi=1"));
  assert.ok(url.includes("playsinline=1"));
  assert.ok(url.includes("controls=0"));
  assert.ok(url.includes("fs=0"));
  assert.ok(url.includes("cc_load_policy=0"));
  assert.ok(url.includes("disablekb=1"));
  assert.ok(url.includes("start=27"));
  assert.ok(
    url.includes(
      `origin=${encodeURIComponent("https://muhendislik-site.vercel.app")}`
    )
  );
});

test("tokenizeSegmentWords, computeWordTimings, findActiveWordIndex, and getWordSeekTime stay synchronized", () => {
  const seg = {
    en: "Don't ever let somebody tell you, you can't do something.",
    startSec: 26.5,
    endSec: 32.5,
  };

  const tokens = tokenizeSegmentWords(seg.en);
  const words = tokens.filter((t) => t.isWord);
  assert.equal(words.length, 10);
  assert.equal(words[0].raw, "Don't");
  assert.equal(words[9].raw, "something");

  const windows = computeWordTimings(seg);
  assert.equal(windows.length, 10);
  assert.equal(windows[0].startSec, 26.5);
  assert.equal(windows[windows.length - 1].endSec, 32.5);

  for (let i = 1; i < windows.length; i += 1) {
    assert.ok(windows[i].startSec >= windows[i - 1].endSec - 0.002);
    assert.ok(windows[i].endSec > windows[i].startSec);
  }

  assert.equal(findActiveWordIndex(seg, 26.55), 0);
  assert.equal(findActiveWordIndex(seg, 32.4), 9);
  assert.equal(findActiveWordIndex(seg, 20), -1);

  const midSeek = getWordSeekTime(seg, 5);
  assert.ok(midSeek >= seg.startSec && midSeek <= windows[5].startSec);
  assert.equal(getWordSeekTime(seg, 0), seg.startSec);
});

test("extractYoutubeVideoId parses standard watch, youtu.be, embed, shorts, and raw IDs", () => {
  assert.equal(extractYoutubeVideoId("UF8uR6Z6KLc"), "UF8uR6Z6KLc");
  assert.equal(
    extractYoutubeVideoId("https://www.youtube.com/watch?v=eRsGyueVLvQ&t=107s"),
    "eRsGyueVLvQ"
  );
  assert.equal(
    extractYoutubeVideoId("https://youtu.be/MMmOLN5zBLY?si=abc"),
    "MMmOLN5zBLY"
  );
  assert.equal(
    extractYoutubeVideoId("https://www.youtube.com/embed/7rdQE_Gbw0M"),
    "7rdQE_Gbw0M"
  );
  assert.equal(
    extractYoutubeVideoId("https://www.youtube.com/shorts/hrISPUpa3sc"),
    "hrISPUpa3sc"
  );
  assert.equal(extractYoutubeVideoId("not-a-valid-url"), null);
});

test("timestamp formatting, clamping, filtering, stats, and YouTube status helpers behave accurately", () => {
  assert.equal(formatMediaTimestamp(0), "0:00");
  assert.equal(formatMediaTimestamp(65), "1:05");
  assert.equal(formatMediaTimestamp(125.9), "2:05");
  assert.equal(formatMediaTimestamp(-4), "0:00");

  const clip = REAL_MEDIA_CLIPS[0];
  assert.equal(computeClipDuration(clip), clip.clipEndSec - clip.clipStartSec);
  assert.equal(clampClipTime(clip, -10), clip.clipStartSec);
  assert.equal(clampClipTime(clip, 9999), clip.clipEndSec);
  assert.equal(computeClipProgressRatio(clip, clip.clipStartSec), 0);
  assert.equal(computeClipProgressRatio(clip, clip.clipEndSec), 1);

  assert.equal(filterRealMediaClips(REAL_MEDIA_CLIPS, "ALL").length, 108);
  assert.equal(filterRealMediaClips(REAL_MEDIA_CLIPS, "movie").length, 36);
  assert.equal(filterRealMediaClips(REAL_MEDIA_CLIPS, "series").length, 29);
  assert.equal(filterRealMediaClips(REAL_MEDIA_CLIPS, "animation").length, 32);

  const progress = createEmptyRealMediaProgress();
  progress.records[clip.id] = {
    completed: true,
    playCount: 2,
    lastPositionSec: 20,
    bookmarkedSegmentIds: [clip.segments[0].id],
    updatedAt: 1000,
  };
  const stats = computeRealMediaStats(progress, REAL_MEDIA_CLIPS);
  assert.equal(stats.totalClips, 108);
  assert.equal(stats.listenedCount, 1);
  assert.equal(stats.completedCount, 1);
  assert.equal(stats.totalBookmarks, 1);

  const statsByIds = computeRealMediaStats(progress, REAL_MEDIA_CLIP_IDS);
  assert.deepEqual(statsByIds, stats);

  assert.equal(mapYoutubeStateToStatus(1), "playing");
  assert.equal(mapYoutubeStateToStatus(2), "paused");
  assert.equal(mapYoutubeStateToStatus(3), "buffering");
  assert.equal(mapYoutubeStateToStatus(0), "ended");
  assert.ok(describeYoutubeErrorCode(150).includes("gömülü"));
  assert.ok(describeYoutubeErrorCode(153).includes("yönlendiren"));
});

test("resolveNextPlayerStatusAfterSeek preserves playing state on buffered seeks and buffers cold states", () => {
  assert.equal(resolveNextPlayerStatusAfterSeek(1), "playing");
  assert.equal(resolveNextPlayerStatusAfterSeek(2), "buffering");
  assert.equal(resolveNextPlayerStatusAfterSeek(5), "buffering");
  assert.equal(resolveNextPlayerStatusAfterSeek(-1), "buffering");
  assert.equal(resolveNextPlayerStatusAfterSeek(null), "buffering");
});

test("resolveTtsJumpSegmentIndex advances/retreats out of long sentences instead of looping in place", () => {
  const segs = [
    { startSec: 27.03, endSec: 32.13 },
    { startSec: 35.69, endSec: 45.57 }, // 9.88s long sentence
    { startSec: 47.4, endSec: 53.52 },
  ];

  // +5s from start of a 9.88s sentence MUST still advance to segment 2!
  assert.equal(
    resolveTtsJumpSegmentIndex({
      segments: segs,
      activeSegmentIdx: 1,
      currentSec: 35.69,
      deltaSec: 5,
      clipStartSec: 27.03,
      clipEndSec: 53.52,
    }),
    2
  );

  // -5s from start of segment 1 MUST step back to segment 0
  assert.equal(
    resolveTtsJumpSegmentIndex({
      segments: segs,
      activeSegmentIdx: 1,
      currentSec: 35.69,
      deltaSec: -5,
      clipStartSec: 27.03,
      clipEndSec: 53.52,
    }),
    0
  );

  // Clamps cleanly at edges
  assert.equal(
    resolveTtsJumpSegmentIndex({
      segments: segs,
      activeSegmentIdx: 0,
      currentSec: 27.03,
      deltaSec: -5,
      clipStartSec: 27.03,
      clipEndSec: 53.52,
    }),
    0
  );
  assert.equal(
    resolveTtsJumpSegmentIndex({
      segments: segs,
      activeSegmentIdx: 2,
      currentSec: 47.4,
      deltaSec: 5,
      clipStartSec: 27.03,
      clipEndSec: 53.52,
    }),
    2
  );
});

test("shouldSeekYoutubeOnResume detects drift after offline TTS listening and verifies PBS acoustic alignment", () => {
  assert.equal(shouldSeekYoutubeOnResume(null, 30), true);
  assert.equal(shouldSeekYoutubeOnResume(10, 35), true);
  assert.equal(shouldSeekYoutubeOnResume(35.4, 35), false);
  assert.equal(shouldSeekYoutubeOnResume(33.2, 35), true);

  const pbs = REAL_MEDIA_CLIPS.find((c) => c.id === "rm-news-pbs-movies");
  assert.ok(pbs, "PBS NewsHour clip must exist");
  assert.equal(pbs.clipStartSec, 0.26);
  assert.equal(pbs.segments[0].startSec, 0.26);
  assert.equal(pbs.segments[0].endSec, 6.16);
  assert.equal(pbs.segments[0].wordTimings?.length, 26);
  assert.equal(pbs.segments[3].startSec, 17.26);
  assert.equal(pbs.clipEndSec, 43.69);
  assert.ok(
    !pbs.segments.some((s) => s.en.includes("Good to be here")),
    "PBS transcript must not contain unverified lines"
  );
});

test("ALL 108 clips have complete, strictly monotonic acoustic millisecond wordTimings matching every spoken word token", () => {
  let totalWords = 0;

  for (const clip of REAL_MEDIA_CLIPS) {
    for (const seg of clip.segments) {
      const words = tokenizeSegmentWords(seg.en).filter((t) => t.isWord);
      assert.ok(
        Array.isArray(seg.wordTimings),
        `${seg.id} must have baked acoustic wordTimings`
      );
      assert.equal(
        seg.wordTimings.length,
        words.length,
        `${seg.id} wordTimings length (${seg.wordTimings.length}) must match word count (${words.length})`
      );

      let prevEnd = seg.startSec - 0.005;
      for (let i = 0; i < seg.wordTimings.length; i += 1) {
        const [start, end] = seg.wordTimings[i];
        assert.ok(
          Number.isFinite(start) && Number.isFinite(end),
          `${seg.id}[${i}] non-finite timing`
        );
        assert.ok(
          end > start,
          `${seg.id}[${i}] end (${end}) must exceed start (${start})`
        );
        assert.ok(
          end - start >= 0.015 && end - start <= 2.05,
          `${seg.id}[${i}] word duration (${(end - start).toFixed(3)}s) out of realistic bounds`
        );
        assert.ok(
          start >= prevEnd - 0.002,
          `${seg.id}[${i}] overlaps previous word (${start} < ${prevEnd})`
        );
        assert.ok(
          start >= clip.clipStartSec - 0.01 && end <= clip.clipEndSec + 0.01,
          `${seg.id}[${i}] outside clip bounds`
        );
        prevEnd = end;
        totalWords += 1;
      }

      // First and last word timings must anchor segment startSec / endSec tightly
      assert.ok(
        Math.abs(seg.wordTimings[0][0] - seg.startSec) <= 0.02,
        `${seg.id} first word start must match seg.startSec`
      );
      assert.ok(
        Math.abs(
          seg.wordTimings[seg.wordTimings.length - 1][1] - seg.endSec
        ) <= 0.02,
        `${seg.id} last word end must match seg.endSec`
      );

      // computeWordTimings must return exact acoustic timings & WeakMap cache hit
      const w1 = computeWordTimings(seg);
      const w2 = computeWordTimings(seg);
      assert.strictEqual(w1, w2, "computeWordTimings must cache by reference");
      assert.equal(w1[0].startSec, seg.wordTimings[0][0]);
      assert.equal(
        w1[w1.length - 1].endSec,
        seg.wordTimings[seg.wordTimings.length - 1][1]
      );
    }
  }

  assert.ok(
    totalWords >= 9500,
    `Expected >= 9500 acoustically aligned words across 108 clips, got ${totalWords}`
  );
});

test("MediaSyncClock extrapolates smoothly at 60 FPS, respects playbackRate, guards stalls, and avoids backward micro-jitter", () => {
  // Start clock paused at 10.000s
  let clock = createMediaSyncClock(10.0, 1000, { rate: 1, isPlaying: false });
  assert.equal(sampleMediaSyncClock(clock, 1500), 10.0);

  // First YouTube tick at t=1000ms -> 10.000s
  clock = ingestYoutubeClockSample(clock, 10.0, 1000, 1);
  assert.equal(
    Number(sampleMediaSyncClock(clock, 1000).toFixed(3)),
    Number((10.0 + DEFAULT_YT_LEAD_COMP_SEC).toFixed(3))
  );

  // Between 250ms YT ticks (120ms later at t=1120ms), clock smoothly extrapolates +0.120s
  const midSample = sampleMediaSyncClock(clock, 1120);
  assert.ok(
    Math.abs(midSample - (10.12 + DEFAULT_YT_LEAD_COMP_SEC)) < 0.001,
    `expected smooth 120ms extrapolation, got ${midSample}`
  );

  // Repeated unchanged YouTube sample at t=1180ms does NOT reset extrapolation
  clock = ingestYoutubeClockSample(clock, 10.0, 1180, 1);
  assert.ok(
    Math.abs(
      sampleMediaSyncClock(clock, 1180) - (10.18 + DEFAULT_YT_LEAD_COMP_SEC)
    ) < 0.001
  );

  // Stall ceiling: if YT freezes at 10.0s for 2 full seconds (t=3000ms), clock MUST cap at 10.0 + 0.42s + lead
  const stalled = sampleMediaSyncClock(clock, 3000);
  assert.ok(
    stalled <= 10.42 + DEFAULT_YT_LEAD_COMP_SEC + 0.001,
    `stall ceiling must prevent runaway drift, got ${stalled}`
  );

  // Playback rate 1.25x scales extrapolation proportionally
  clock = seekMediaSyncClock(clock, 20.0, 4000, false, 1.25);
  clock = ingestYoutubeClockSample(clock, 20.0, 4000, 1.25);
  const fastSample = sampleMediaSyncClock(clock, 4200); // 200ms * 1.25 = 0.250s
  assert.ok(
    Math.abs(fastSample - (20.25 + DEFAULT_YT_LEAD_COMP_SEC)) < 0.001,
    `expected 1.25x scaled extrapolation, got ${fastSample}`
  );

  // Micro negative jitter (-50ms behind predicted) must NOT jump highlight backward!
  const beforeJitter = sampleMediaSyncClock(clock, 4200);
  clock = ingestYoutubeClockSample(clock, 20.2, 4200, 1.25);
  const afterJitter = sampleMediaSyncClock(clock, 4200);
  assert.ok(
    afterJitter >= beforeJitter - 0.001,
    `micro negative jitter must not flicker backward (${afterJitter} < ${beforeJitter})`
  );

  // Hard snap on large jump (> 0.22s, e.g. user scrubbed to 35.0s)
  clock = ingestYoutubeClockSample(clock, 35.0, 4500, 1);
  assert.ok(
    Math.abs(
      sampleMediaSyncClock(clock, 4500) - (35.0 + DEFAULT_YT_LEAD_COMP_SEC)
    ) < 0.001
  );

  // Pause freezes exact position without lead offset
  clock = pauseMediaSyncClock(clock, 4600);
  assert.equal(sampleMediaSyncClock(clock, 6000), sampleMediaSyncClock(clock, 4600));
});

test("findActiveWordState & findActiveSegmentAndWord honor real silence pauses without flicker", () => {
  const sintel = REAL_MEDIA_CLIPS.find((c) => c.id === "rm-movie-sintel");
  assert.ok(sintel, "Sintel clip must exist");

  // snt-08: "Someone very dear? A kindred spirit? A dragon." has a dramatic 2.36s silence before "A dragon."
  const seg = sintel.segments.find((s) => s.id === "snt-08");
  assert.ok(seg && seg.wordTimings, "snt-08 must have acoustic wordTimings");

  const spiritTiming = seg.wordTimings[5]; // "spirit"
  const aTiming = seg.wordTimings[6]; // "A"
  assert.ok(
    aTiming[0] - spiritTiming[1] > 2.0,
    "snt-08 must preserve real >2s dramatic silence before 'A dragon.'"
  );

  // During "spirit", word 5 is active and words 0..4 are passed
  const onSpirit = findActiveWordState(seg, (spiritTiming[0] + spiritTiming[1]) / 2);
  assert.equal(onSpirit.wordIndex, 5);
  assert.equal(onSpirit.passedUntilWordIndex, 4);

  // Mid-silence between "spirit?" and "A": NO word falsely highlighted, words 0..5 stay passed!
  const midSilence = findActiveWordState(seg, (spiritTiming[1] + aTiming[0]) / 2);
  assert.equal(midSilence.wordIndex, -1);
  assert.equal(midSilence.passedUntilWordIndex, 5);

  // Exact onset of "A": snaps immediately to word 6!
  const onA = findActiveWordState(seg, aTiming[0] + 0.005);
  assert.equal(onA.wordIndex, 6);
  assert.equal(onA.passedUntilWordIndex, 5);

  // Short consonant gap (<= 140ms) holds previous word smoothly without blinking off
  const shortGapSeg = {
    en: "Hello world.",
    startSec: 1.0,
    endSec: 2.0,
    wordTimings: [
      [1.0, 1.4],
      [1.48, 2.0], // 80ms tiny gap
    ] as const,
  };
  assert.equal(findActiveWordState(shortGapSeg, 1.44).wordIndex, 0);

  // Combined findActiveSegmentAndWord
  const cursor = findActiveSegmentAndWord(
    sintel.segments,
    (spiritTiming[0] + spiritTiming[1]) / 2,
    true
  );
  assert.equal(cursor.segmentIndex, 7);
  assert.equal(cursor.wordIndex, 5);
  assert.equal(cursor.passedUntilWordIndex, 4);
});

test("mapSegmentWordIndexToLookupIndex maintains 1-to-1 parity with InteractiveSentence across numeric & hyphenated tokens", () => {
  // teds-01: "In 1965, 17-year-old high school student Randy Gardner stayed awake for 264 hours."
  const sleepClip = REAL_MEDIA_CLIPS.find((c) => c.id === "rm-anim-sleep");
  assert.ok(sleepClip);
  const teds01 = sleepClip.segments[0];
  const rmWords = tokenizeSegmentWords(teds01.en).filter((t) => t.isWord);
  const icWords = analyzeSentenceChunks(teds01.en, null).tokens.filter(
    (t) => t.isWord
  );

  // Pure numeric token "1965" (rm index 1) is not a dictionary word in InteractiveSentence -> null
  assert.equal(rmWords[1].raw, "1965");
  assert.equal(mapSegmentWordIndexToLookupIndex(teds01.en, 1), null);

  // Hyphenated "17-year-old" (rm index 2) maps to "year-old" in InteractiveSentence
  assert.equal(rmWords[2].raw, "17-year-old");
  const mappedYearOld = mapSegmentWordIndexToLookupIndex(teds01.en, 2);
  assert.notEqual(mappedYearOld, null);
  assert.equal(icWords[mappedYearOld!].text, "year-old");

  // Subsequent words ("high", "school", "Gardner", "hours") MUST map to the EXACT same word!
  for (const target of ["high", "school", "Gardner", "stayed", "hours"]) {
    const rmIdx = rmWords.findIndex((w) => w.raw === target);
    assert.ok(rmIdx >= 0, `expected ${target} in rmWords`);
    const mapped = mapSegmentWordIndexToLookupIndex(teds01.en, rmIdx);
    assert.notEqual(mapped, null);
    assert.equal(
      icWords[mapped!].text,
      target,
      `Sözlük Bak highlight for '${target}' must not drift`
    );
  }

  // Verify across ALL 108 clips that every alphabetic word maps cleanly to matching InteractiveSentence text
  for (const clip of REAL_MEDIA_CLIPS) {
    for (const seg of clip.segments) {
      const words = tokenizeSegmentWords(seg.en).filter((t) => t.isWord);
      const ic = analyzeSentenceChunks(seg.en, null).tokens.filter((t) => t.isWord);
      for (const w of words) {
        if (/^[A-Za-z]+$/.test(w.raw)) {
          const mapped = mapSegmentWordIndexToLookupIndex(seg.en, w.wordIndex);
          assert.notEqual(mapped, null, `${seg.id} word '${w.raw}' must map`);
          const icText = ic[mapped!].text.toLowerCase();
          const wText = w.raw.toLowerCase();
          const isDottedPart = icText.includes(".") && icText.split(".").includes(wText);
          assert.ok(
            icText === wText || isDottedPart,
            `${seg.id} parity mismatch for '${w.raw}' -> '${ic[mapped!].text}'`
          );
        }
      }
    }
  }
});

test("tokenizeSegmentWords preserves accented Unicode words without splitting", () => {
  const pinaTokens = tokenizeSegmentWords("Anyone want a mango Piña Colada?")
    .filter((t) => t.isWord)
    .map((t) => t.raw);
  assert.deepEqual(pinaTokens, ["Anyone", "want", "a", "mango", "Piña", "Colada"]);

  const frereTokens = tokenizeSegmentWords("Au contraire, mon frère.")
    .filter((t) => t.isWord)
    .map((t) => t.raw);
  assert.deepEqual(frereTokens, ["Au", "contraire", "mon", "frère"]);
});

test("filterRealMediaCatalog and countRealMediaByLevel filter by category, CEFR level, status, and Turkish/English search", () => {
  const levels = countRealMediaByLevel(REAL_MEDIA_CLIPS);
  assert.equal(levels.A2 + levels.B1 + levels.B2 + levels.C1, 108);
  assert.ok(levels.A2 >= 15 && levels.B1 >= 40 && levels.B2 >= 30 && levels.C1 >= 8);

  assert.equal(normalizeRealMediaSearchText("İstanbul Çığır"), "istanbul cigir");

  const spiderMatches = filterRealMediaCatalog(REAL_MEDIA_CLIPS, {
    query: "Spider-Man",
  });
  assert.ok(spiderMatches.length >= 4, "expected Spider-Man clips");

  const brooklynSeries = filterRealMediaCatalog(REAL_MEDIA_CLIPS, {
    category: "series",
    query: "Brooklyn",
  });
  assert.equal(brooklynSeries.length, 1);

  const a2Animations = filterRealMediaCatalog(REAL_MEDIA_CLIPS, {
    category: "animation",
    level: "A2",
  });
  assert.ok(a2Animations.length >= 5);
  for (const c of a2Animations) {
    assert.equal(c.category, "animation");
    assert.equal(c.level, "A2");
  }

  const progress = createEmptyRealMediaProgress();
  progress.records["rm-mov-01"] = {
    completed: false,
    playCount: 1,
    lastPositionSec: 32,
    bookmarkedSegmentIds: ["smm-01"],
    updatedAt: 1000,
  };
  assert.equal(
    filterRealMediaCatalog(REAL_MEDIA_CLIPS, { status: "listened" }, progress).length,
    1
  );
  assert.equal(
    filterRealMediaCatalog(REAL_MEDIA_CLIPS, { status: "bookmarked" }, progress).length,
    1
  );
  assert.equal(
    filterRealMediaCatalog(REAL_MEDIA_CLIPS, { status: "unlistened" }, progress).length,
    107
  );
});

test("100% of spoken alphabetic words across all 108 clips resolve in the offline Turkish dictionary (zero missing lookups)", () => {
  const bundle = JSON.parse(
    fs.readFileSync("public/data/ingilizce-lexicon.v1.json", "utf8")
  );
  const missing: string[] = [];

  for (const clip of REAL_MEDIA_CLIPS) {
    for (const seg of clip.segments) {
      const rmWords = tokenizeSegmentWords(seg.en)
        .filter((t) => t.isWord)
        .map((t) => t.raw);
      const icWords = analyzeSentenceChunks(seg.en, null)
        .tokens.filter((t) => t.isWord)
        .map((t) => t.text);
      for (const raw of [...rmWords, ...icWords]) {
        if (!/[A-Za-z]/.test(raw)) continue;
        if (!lookupEnglishWord(raw, bundle).found && !missing.includes(raw)) {
          missing.push(raw);
        }
      }
    }
  }

  assert.deepEqual(
    missing,
    [],
    `Missing dictionary lookups in real-media clips: ${missing.join(", ")}`
  );
});

test("buildDiscoveryCatalogOrder preserves all 108 unique clips and showcases movie, series, and animation scenes in the opening fold", () => {
  const ordered = buildDiscoveryCatalogOrder(REAL_MEDIA_CLIPS);
  assert.equal(ordered.length, REAL_MEDIA_CLIPS.length);
  assert.equal(new Set(ordered.map((c) => c.id)).size, REAL_MEDIA_CLIPS.length);

  const firstSixCategories = ordered.slice(0, 6).map((c) => c.category);
  assert.deepEqual(firstSixCategories, [
    "movie",
    "series",
    "animation",
    "movie",
    "series",
    "animation",
  ]);
  assert.ok(ordered[0].id.startsWith("rm-mov-"));
  assert.ok(ordered[1].id.startsWith("rm-ser-"));
  assert.ok(ordered[2].id.startsWith("rm-ani-"));
});

test("getYoutubeThumbnailUrl and formatRealMediaCardTitle produce valid thumbnails and non-duplicated titles across all 108 clips", () => {
  assert.equal(
    getYoutubeThumbnailUrl("Rt_UqUm38BI"),
    "https://i.ytimg.com/vi/Rt_UqUm38BI/mqdefault.jpg"
  );
  assert.equal(
    formatRealMediaCardTitle({
      titleTr: "Ayna Boyutu Yüzleşmesi · Spider-Man: No Way Home",
      sourceName: "Spider-Man: No Way Home",
    }),
    "Ayna Boyutu Yüzleşmesi"
  );
  assert.equal(
    formatRealMediaCardTitle({
      titleTr: "Demokrasi ve Gündelik Hayat · Barack Obama",
      sourceName: "Barack Obama · PBS",
    }),
    "Demokrasi ve Gündelik Hayat"
  );
  assert.equal(
    formatRealMediaCardTitle({
      titleTr: "Sadece Sahne Başlığı",
      sourceName: "The Matrix",
    }),
    "Sadece Sahne Başlığı"
  );

  for (const clip of REAL_MEDIA_CLIPS) {
    const thumb = getYoutubeThumbnailUrl(clip.youtubeId);
    assert.match(thumb, /^https:\/\/i\.ytimg\.com\/vi\/[A-Za-z0-9_-]{11}\/mqdefault\.jpg$/);
    const poster = getYoutubePosterUrl(clip.youtubeId);
    assert.match(poster, /^https:\/\/i\.ytimg\.com\/vi\/[A-Za-z0-9_-]{11}\/hqdefault\.jpg$/);
    const title = formatRealMediaCardTitle(clip);
    assert.ok(title.length >= 4, `clean title too short for ${clip.id}: ${title}`);
  }
});

test("resolveVideoOverlayMode cleanly transitions idle, buffering, playing, paused, and ended across YouTube and offline TTS modes", () => {
  // YouTube initial idle / ready / cold loading -> clean poster-play (zero YouTube UI)
  assert.equal(
    resolveVideoOverlayMode({
      audioSource: "youtube",
      status: "idle",
      hasStartedPlayback: false,
      ttsSpeaking: false,
      ttsEnded: false,
    }),
    "poster-play"
  );
  assert.equal(
    resolveVideoOverlayMode({
      audioSource: "youtube",
      status: "loading",
      hasStartedPlayback: false,
      ttsSpeaking: false,
      ttsEnded: false,
    }),
    "poster-play"
  );
  assert.equal(
    resolveVideoOverlayMode({
      audioSource: "youtube",
      status: "loading",
      hasStartedPlayback: true,
      ttsSpeaking: false,
      ttsEnded: false,
    }),
    "buffering"
  );
  assert.equal(
    resolveVideoOverlayMode({
      audioSource: "youtube",
      status: "buffering",
      hasStartedPlayback: true,
      ttsSpeaking: false,
      ttsEnded: false,
    }),
    "buffering"
  );
  assert.equal(
    resolveVideoOverlayMode({
      audioSource: "youtube",
      status: "playing",
      hasStartedPlayback: true,
      ttsSpeaking: false,
      ttsEnded: false,
    }),
    "playing"
  );
  assert.equal(
    resolveVideoOverlayMode({
      audioSource: "youtube",
      status: "paused",
      hasStartedPlayback: true,
      ttsSpeaking: false,
      ttsEnded: false,
    }),
    "paused"
  );
  assert.equal(
    resolveVideoOverlayMode({
      audioSource: "youtube",
      status: "ended",
      hasStartedPlayback: true,
      ttsSpeaking: false,
      ttsEnded: false,
    }),
    "ended"
  );

  // Offline TTS mode shares the exact same play/pause/ended overlay contract
  assert.equal(
    resolveVideoOverlayMode({
      audioSource: "tts",
      status: "ready",
      hasStartedPlayback: false,
      ttsSpeaking: false,
      ttsEnded: false,
    }),
    "poster-play"
  );
  assert.equal(
    resolveVideoOverlayMode({
      audioSource: "tts",
      status: "ready",
      hasStartedPlayback: true,
      ttsSpeaking: true,
      ttsEnded: false,
    }),
    "playing"
  );
  assert.equal(
    resolveVideoOverlayMode({
      audioSource: "tts",
      status: "ready",
      hasStartedPlayback: true,
      ttsSpeaking: false,
      ttsEnded: false,
    }),
    "paused"
  );
  assert.equal(
    resolveVideoOverlayMode({
      audioSource: "tts",
      status: "ready",
      hasStartedPlayback: true,
      ttsSpeaking: false,
      ttsEnded: true,
    }),
    "ended"
  );
});

test("fullscreen cinema helpers compute safe overscan, short-landscape detection, HUD auto-hide, caption visibility, and millisecond word states", () => {
  // Overscan scales smoothly from minimum 64px on phones up to capped 130px on 4K displays
  assert.equal(computeFullscreenOverscanPx(0), 64);
  assert.equal(computeFullscreenOverscanPx(360), 64);
  assert.equal(computeFullscreenOverscanPx(810), 113);
  assert.equal(computeFullscreenOverscanPx(1440), 130);

  // Phone landscape vs portrait & desktop detection
  assert.equal(isShortLandscapeViewport(844, 390), true);
  assert.equal(isShortLandscapeViewport(667, 375), true);
  assert.equal(isShortLandscapeViewport(390, 844), false);
  assert.equal(isShortLandscapeViewport(768, 1024), false);
  assert.equal(isShortLandscapeViewport(1440, 900), false);
  assert.equal(isShortLandscapeViewport(1024, 500), false);

  // Fullscreen HUD auto-hides only during active playback once idle
  assert.equal(
    resolveFullscreenHudVisible({
      isFullscreen: false,
      overlayMode: "paused",
      hudRevealed: true,
    }),
    false
  );
  assert.equal(
    resolveFullscreenHudVisible({
      isFullscreen: true,
      overlayMode: "playing",
      hudRevealed: false,
    }),
    false
  );
  assert.equal(
    resolveFullscreenHudVisible({
      isFullscreen: true,
      overlayMode: "playing",
      hudRevealed: true,
    }),
    true
  );
  assert.equal(
    resolveFullscreenHudVisible({
      isFullscreen: true,
      overlayMode: "paused",
      hudRevealed: false,
    }),
    true
  );
  assert.equal(
    resolveFullscreenHudVisible({
      isFullscreen: true,
      overlayMode: "ended",
      hudRevealed: false,
    }),
    true
  );

  // Fullscreen YouTube-style English caption shows in all active states except clip end Replay screen
  assert.equal(
    shouldShowFullscreenCaption({
      isFullscreen: false,
      overlayMode: "playing",
      hasText: true,
    }),
    false
  );
  assert.equal(
    shouldShowFullscreenCaption({
      isFullscreen: true,
      overlayMode: "playing",
      hasText: true,
    }),
    true
  );
  assert.equal(
    shouldShowFullscreenCaption({
      isFullscreen: true,
      overlayMode: "paused",
      hasText: true,
    }),
    true
  );
  assert.equal(
    shouldShowFullscreenCaption({
      isFullscreen: true,
      overlayMode: "ended",
      hasText: true,
    }),
    false
  );
  assert.equal(
    shouldShowFullscreenCaption({
      isFullscreen: true,
      overlayMode: "playing",
      hasText: false,
    }),
    false
  );

  // Millisecond word visual state parity (active vs passed vs upcoming, including silence gaps where active === -1)
  assert.equal(resolveSubtitleWordVisualState(3, 3, 2), "active");
  assert.equal(resolveSubtitleWordVisualState(2, 3, 2), "passed");
  assert.equal(resolveSubtitleWordVisualState(4, 3, 2), "upcoming");
  assert.equal(resolveSubtitleWordVisualState(2, -1, 2), "passed");
  assert.equal(resolveSubtitleWordVisualState(3, -1, 2), "upcoming");
});

test("portrait video fullscreen button, Escape arbitration, CC toggle, and fit scaling stay deterministic", () => {
  // Portrait viewport detection
  assert.equal(isPortraitViewport(390, 844), true);
  assert.equal(isPortraitViewport(768, 1024), true);
  assert.equal(isPortraitViewport(667, 375), false);
  assert.equal(isPortraitViewport(844, 390), false);
  assert.equal(isPortraitViewport(1440, 900), false);
  assert.equal(isPortraitViewport(500, 500), false);

  // Portrait on-video fullscreen button appears ONLY in portrait normal mode (never landscape, fullscreen, or ended)
  assert.equal(
    shouldShowPortraitVideoFullscreenButton({
      isFullscreen: false,
      isPortrait: true,
      overlayMode: "poster-play",
    }),
    true
  );
  assert.equal(
    shouldShowPortraitVideoFullscreenButton({
      isFullscreen: false,
      isPortrait: true,
      overlayMode: "playing",
    }),
    true
  );
  assert.equal(
    shouldShowPortraitVideoFullscreenButton({
      isFullscreen: false,
      isPortrait: true,
      overlayMode: "paused",
    }),
    true
  );
  assert.equal(
    shouldShowPortraitVideoFullscreenButton({
      isFullscreen: false,
      isPortrait: true,
      overlayMode: "ended",
    }),
    false
  );
  assert.equal(
    shouldShowPortraitVideoFullscreenButton({
      isFullscreen: false,
      isPortrait: false,
      overlayMode: "playing",
    }),
    false
  );
  assert.equal(
    shouldShowPortraitVideoFullscreenButton({
      isFullscreen: true,
      isPortrait: true,
      overlayMode: "playing",
    }),
    false
  );

  // Opening any fullscreen top-layer panel hides background HUD controls
  assert.equal(
    resolveFullscreenHudVisible({
      isFullscreen: true,
      overlayMode: "paused",
      hudRevealed: true,
      anyOverlayPanelOpen: true,
    }),
    false
  );
  assert.equal(
    resolveFullscreenHudVisible({
      isFullscreen: true,
      overlayMode: "paused",
      hudRevealed: true,
      anyOverlayPanelOpen: false,
    }),
    true
  );

  // Disabling CC hides fullscreen captions immediately even while playing
  assert.equal(
    shouldShowFullscreenCaption({
      isFullscreen: true,
      overlayMode: "playing",
      hasText: true,
      captionsEnabled: false,
    }),
    false
  );
  assert.equal(
    shouldShowFullscreenCaption({
      isFullscreen: true,
      overlayMode: "playing",
      hasText: true,
      captionsEnabled: true,
    }),
    true
  );

  // Layered Escape arbitration: word lookup → transcript → options → exit fullscreen
  assert.equal(
    resolveFullscreenEscapeAction({
      isFullscreen: false,
      fsWordLookupOpen: true,
      fsTranscriptOpen: true,
      fsOptionsOpen: true,
    }),
    "none"
  );
  assert.equal(
    resolveFullscreenEscapeAction({
      isFullscreen: true,
      fsWordLookupOpen: true,
      fsTranscriptOpen: true,
      fsOptionsOpen: true,
    }),
    "close-word-lookup"
  );
  assert.equal(
    resolveFullscreenEscapeAction({
      isFullscreen: true,
      fsWordLookupOpen: false,
      fsTranscriptOpen: true,
      fsOptionsOpen: true,
    }),
    "close-transcript"
  );
  assert.equal(
    resolveFullscreenEscapeAction({
      isFullscreen: true,
      fsWordLookupOpen: false,
      fsTranscriptOpen: false,
      fsOptionsOpen: true,
    }),
    "close-options"
  );
  assert.equal(
    resolveFullscreenEscapeAction({
      isFullscreen: true,
      fsWordLookupOpen: false,
      fsTranscriptOpen: false,
      fsOptionsOpen: false,
    }),
    "exit-fullscreen"
  );

  // Video fit mode scaling (contain = 1, fill adapts landscape aspect ratios safely in [1, 1.38])
  assert.equal(computeFullscreenVideoScale(844, 390, "contain"), 1);
  assert.equal(computeFullscreenVideoScale(390, 844, "fill"), 1);
  assert.equal(computeFullscreenVideoScale(1920, 1080, "fill"), 1);
  const widePhoneScale = computeFullscreenVideoScale(844, 390, "fill");
  assert.ok(
    widePhoneScale > 1.2 && widePhoneScale < 1.25,
    `Expected ~1.217 fill scale on 844x390, got ${widePhoneScale}`
  );
  const desktop1610Scale = computeFullscreenVideoScale(1440, 900, "fill");
  assert.ok(
    desktop1610Scale > 1.1 && desktop1610Scale < 1.13,
    `Expected ~1.111 fill scale on 1440x900, got ${desktop1610Scale}`
  );
  const ultraWideScale = computeFullscreenVideoScale(3440, 1080, "fill");
  assert.equal(ultraWideScale, 1.38);
});






