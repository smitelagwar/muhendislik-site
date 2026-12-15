import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  computeRmsLevel,
  resampleLinearMono,
  trimAndNormalizePcm,
} from "../../src/lib/ingilizce/offline-stt";
import {
  computeWordSimilarity,
  englishPhoneticKey,
  evaluateSpokenSentence,
  sanitizeWhisperTranscript,
} from "../../src/lib/ingilizce/pronunciation-evaluator";

describe("Offline Pronunciation Evaluator — Alignment & Diagnostics", () => {
  it("scores an exact spoken sentence at 100% with grammarFocusMatched=true", () => {
    const report = evaluateSpokenSentence(
      "I still have a few minutes before my bus arrives.",
      "I still have a few minutes before my bus arrives.",
      "a few minutes"
    );

    assert.equal(report.score, 100);
    assert.equal(report.grade, "excellent");
    assert.equal(report.grammarFocusMatched, true);
    assert.equal(report.counts.correct, 10);
    assert.equal(report.counts.unclear, 0);
    assert.equal(report.counts.wrong, 0);
    assert.equal(report.counts.missing, 0);
    assert.deepEqual(report.extraWords, []);
    assert.equal(
      report.words.filter((w) => w.inGrammarFocus).length,
      3,
      "'a few minutes' 3 hedef kelimeyi gramer odağı olarak işaretlemeli"
    );
  });

  it("handles English contractions and numbers seamlessly without shifting alignment", () => {
    const contr1 = evaluateSpokenSentence(
      "She doesn't work on Saturdays.",
      "She does not work on Saturdays.",
      "doesn't work"
    );
    assert.equal(contr1.score, 100);
    assert.equal(contr1.counts.wrong, 0);
    assert.equal(contr1.counts.missing, 0);

    const contr2 = evaluateSpokenSentence(
      "I have lived here for five years.",
      "I've lived here for 5 years",
      "have lived"
    );
    assert.equal(contr2.score, 100);
    assert.equal(contr2.grammarFocusMatched, true);

    const numHyphen = evaluateSpokenSentence(
      "I am twenty-eight years old.",
      "I am 28 years old",
      "am"
    );
    assert.equal(numHyphen.score, 100);
    assert.equal(numHyphen.counts.correct, 5);
  });

  it("accepts true spoken homophones but strictly flags grammar minimal pairs", () => {
    // 'there' vs 'their' sound identical in speech
    const homo = evaluateSpokenSentence(
      "We stayed there for two weeks.",
      "We stayed their four too weeks."
    );
    assert.equal(homo.score, 100);
    assert.equal(homo.counts.correct, 6);

    // 'a few' vs 'few': missing 'a' changes grammar meaning and MUST be flagged!
    const missingArticle = evaluateSpokenSentence(
      "I have a few close friends here.",
      "I have few close friends here.",
      "a few"
    );
    const aWord = missingArticle.words.find((w) => w.targetClean === "a");
    assert.equal(aWord?.status, "missing");
    assert.equal(missingArticle.grammarFocusMatched, false);
    assert.ok(aWord?.tipTr && aWord.tipTr.includes("a"));
  });

  it("distinguishes weak/unclear endings (-ed/-s/th/w-v) from completely wrong words", () => {
    const report = evaluateSpokenSentence(
      "I think she lived with very close friends.",
      "I tink she live with wery close friend.",
      "lived"
    );

    const byWord = new Map(report.words.map((w) => [w.targetClean, w]));
    assert.equal(byWord.get("think")?.status, "unclear");
    assert.ok(byWord.get("think")?.tipTr?.includes("th"));

    assert.equal(byWord.get("lived")?.status, "unclear");
    assert.ok(byWord.get("lived")?.tipTr?.includes("-ed"));

    assert.equal(byWord.get("very")?.status, "unclear");
    assert.ok(byWord.get("very")?.tipTr?.includes("w"));

    assert.equal(byWord.get("friends")?.status, "unclear");
    assert.ok(byWord.get("friends")?.tipTr?.includes("-s"));

    assert.equal(report.grammarFocusMatched, false);

    // Wrong substitution ('in' instead of 'on', 'much' instead of 'many')
    const wrongSub = evaluateSpokenSentence(
      "How many books are on the table?",
      "How much books are in the table?",
      "many"
    );
    const manyWord = wrongSub.words.find((w) => w.targetClean === "many");
    const onWord = wrongSub.words.find((w) => w.targetClean === "on");
    assert.equal(manyWord?.status, "wrong");
    assert.equal(manyWord?.spokenDisplay, "much");
    assert.equal(onWord?.status, "wrong");
    assert.equal(onWord?.spokenDisplay, "in");
  });

  it("detects extra inserted words like Turkish-transfer 'discuss about'", () => {
    const report = evaluateSpokenSentence(
      "Let's discuss the new syllabus after lunch.",
      "Let's discuss about the new syllabus after lunch.",
      "discuss the new syllabus"
    );
    assert.deepEqual(report.extraWords, ["about"]);
    assert.equal(report.counts.correct, 7);
    assert.ok(report.score < 100);
    assert.ok(report.summaryTipTr.includes("about"));
  });

  it("sanitizes Whisper hallucination markers and handles empty silence cleanly", () => {
    assert.equal(
      sanitizeWhisperTranscript("  [BLANK_AUDIO]  Hello world (music)  "),
      "Hello world"
    );

    const silent = evaluateSpokenSentence(
      "She has worked here since 2020.",
      "[BLANK_AUDIO] (silence)",
      "has worked"
    );
    assert.equal(silent.score, 0);
    assert.equal(silent.counts.missing, 6);
    assert.equal(silent.grade, "retry");
    assert.equal(silent.grammarFocusMatched, false);
  });

  it("computes stable phonetic keys and similarity scores", () => {
    assert.equal(englishPhoneticKey("phone"), englishPhoneticKey("fone"));
    assert.ok(computeWordSimilarity("lived", "live") >= 0.65);
    assert.ok(computeWordSimilarity("many", "much") < 0.58);
  });
});

describe("Offline Audio DSP Helpers (16kHz PCM)", () => {
  it("resamples 48kHz mono cleanly to 16kHz and trims leading/trailing silence", () => {
    const sr = 48000;
    const raw48k = new Float32Array(sr); // 1 second
    for (let i = 0; i < sr; i++) {
      raw48k[i] = Math.sin((2 * Math.PI * 440 * i) / sr) * 0.2;
    }
    const resampled = resampleLinearMono(raw48k, 48000, 16000);
    assert.equal(resampled.length, 16000);
    assert.ok(computeRmsLevel(resampled) > 0.1);

    // 1 second silence + 0.5 second quiet speech + 1 second silence at 16kHz
    const padded = new Float32Array(16000 * 2.5);
    for (let i = 16000; i < 24000; i++) {
      padded[i] = Math.sin((2 * Math.PI * 300 * i) / 16000) * 0.08;
    }
    const norm = trimAndNormalizePcm(padded, 16000);
    assert.ok(norm.pcm.length < padded.length, "Baş/son sessizlik kırpılmalı");
    assert.ok(norm.voicedSeconds >= 0.45 && norm.voicedSeconds <= 0.55);
    // Peak should be boosted smoothly without clipping (> 1.0)
    let outPeak = 0;
    for (let i = 0; i < norm.pcm.length; i++) {
      outPeak = Math.max(outPeak, Math.abs(norm.pcm[i]));
    }
    assert.ok(outPeak > 0.5 && outPeak <= 1.0);

    // Pure silence returns voicedSeconds === 0
    const zero = trimAndNormalizePcm(new Float32Array(16000), 16000);
    assert.equal(zero.voicedSeconds, 0);
  });
});
