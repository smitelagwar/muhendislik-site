import test from "node:test";
import assert from "node:assert/strict";
import {
  AUDIO_QUIZ_AUTO_ADVANCE_MS,
  computeAutoAdvanceSnapshot,
  loadAudioQuizStats,
  resetAudioQuizStats,
  saveAudioQuizStats,
  shouldAutoAdvanceOnTimerEnd,
  subscribeAudioQuizStats,
  transitionAudioQuizAutoAdvance,
} from "../../src/lib/ingilizce/audio-quiz";

test("Duy ve Seç otomatik geçiş süresi tam 5 saniye olmalı", () => {
  assert.equal(AUDIO_QUIZ_AUTO_ADVANCE_MS, 5000);
});

test("Doğru cevap sayacı başlatır, yanlış cevap asla başlatmaz", () => {
  const afterCorrect = transitionAudioQuizAutoAdvance("idle", {
    type: "ANSWER_CORRECT",
  });
  assert.equal(afterCorrect, "counting");
  assert.equal(shouldAutoAdvanceOnTimerEnd(afterCorrect), true);

  const afterWrong = transitionAudioQuizAutoAdvance("idle", {
    type: "ANSWER_WRONG",
  });
  assert.equal(afterWrong, "idle");
  assert.equal(shouldAutoAdvanceOnTimerEnd(afterWrong), false);
});

test("Sayaç çalışırken herhangi bir etkileşim sayacı kalıcı olarak iptal eder", () => {
  const cancelEvents = [
    { type: "USER_INTERACTION" } as const,
    { type: "WORD_INSPECT" } as const,
    { type: "SETTINGS_OPEN" } as const,
    { type: "PAGE_HIDDEN" } as const,
  ];

  for (const ev of cancelEvents) {
    const cancelled = transitionAudioQuizAutoAdvance("counting", ev);
    assert.equal(cancelled, "cancelled", `${ev.type} sayacı iptal etmeli`);
    assert.equal(shouldAutoAdvanceOnTimerEnd(cancelled), false);

    // İptal edildikten sonra gelen ek etkileşimler de cancelled durumunda kalmalı
    const stillCancelled = transitionAudioQuizAutoAdvance(cancelled, {
      type: "USER_INTERACTION",
    });
    assert.equal(stillCancelled, "cancelled");
  }

  // Yanlış cevapta (idle) iken etkileşimler durumu bozmamalı
  assert.equal(
    transitionAudioQuizAutoAdvance("idle", { type: "WORD_INSPECT" }),
    "idle"
  );
  assert.equal(
    transitionAudioQuizAutoAdvance("idle", { type: "USER_INTERACTION" }),
    "idle"
  );

  // Yeni soruya geçiş tüm durumları temizce sıfırlamalı
  assert.equal(
    transitionAudioQuizAutoAdvance("counting", { type: "RESET_QUESTION" }),
    "idle"
  );
  assert.equal(
    transitionAudioQuizAutoAdvance("cancelled", { type: "RESET_QUESTION" }),
    "idle"
  );
});

test("Sayaç çubuğu oranı ve kalan saniye hesabı sınır değerlerinde doğru çalışır", () => {
  const start = computeAutoAdvanceSnapshot(0, 5000);
  assert.equal(start.remainingRatio, 1);
  assert.equal(start.remainingSeconds, 5);
  assert.equal(start.completed, false);

  const at1000 = computeAutoAdvanceSnapshot(1000, 5000);
  assert.equal(at1000.remainingRatio, 0.8);
  assert.equal(at1000.remainingSeconds, 4);
  assert.equal(at1000.completed, false);

  const at2500 = computeAutoAdvanceSnapshot(2500, 5000);
  assert.equal(at2500.remainingRatio, 0.5);
  assert.equal(at2500.remainingSeconds, 3);
  assert.equal(at2500.completed, false);

  const almostDone = computeAutoAdvanceSnapshot(4950, 5000);
  assert.equal(almostDone.remainingSeconds, 1);
  assert.equal(almostDone.completed, false);
  assert.ok(almostDone.remainingRatio > 0 && almostDone.remainingRatio < 0.05);

  const done = computeAutoAdvanceSnapshot(5000, 5000);
  assert.equal(done.remainingRatio, 0);
  assert.equal(done.remainingSeconds, 0);
  assert.equal(done.completed, true);

  // Negatif ve süreyi aşan değerler güvenli biçimde kırpılmalı
  const underflow = computeAutoAdvanceSnapshot(-250, 5000);
  assert.equal(underflow.remainingRatio, 1);
  assert.equal(underflow.remainingSeconds, 5);
  assert.equal(underflow.completed, false);

  const overflow = computeAutoAdvanceSnapshot(8400, 5000);
  assert.equal(overflow.remainingRatio, 0);
  assert.equal(overflow.remainingSeconds, 0);
  assert.equal(overflow.completed, true);
});

test("Duy ve Seç istatistikleri sıfırlandığında bellek önbelleği ve dinleyiciler güncellenir", () => {
  let notifications = 0;
  const unsub = subscribeAudioQuizStats(() => {
    notifications += 1;
  });
  try {
    saveAudioQuizStats({
      totalAnswered: 14,
      totalCorrect: 11,
      bestStreak: 6,
      lastDeckId: "B1",
    });
    assert.equal(loadAudioQuizStats().totalAnswered, 14);
    assert.equal(loadAudioQuizStats().bestStreak, 6);
    assert.equal(notifications, 1);

    const cleared = resetAudioQuizStats();
    assert.deepEqual(cleared, {
      totalAnswered: 0,
      totalCorrect: 0,
      bestStreak: 0,
      lastDeckId: "A2",
    });
    assert.deepEqual(loadAudioQuizStats(), cleared);
    assert.equal(notifications, 2);
  } finally {
    unsub();
  }
});
