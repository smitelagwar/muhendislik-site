import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  LISTENING_LEVEL_ORDER,
  LISTENING_PASSAGES,
  LISTENING_SKILL_LABELS,
} from "../../src/lib/ingilizce/listening-comprehension-data";
import {
  computeListeningStats,
  countPassagesByLevel,
  createEmptyListeningProgress,
  evaluateListeningChoice,
  filterListeningPassages,
  joinPassageEnglish,
  parseListeningProgress,
  splitSentenceWithEvidence,
} from "../../src/lib/ingilizce/listening-comprehension";

describe("Dinle ve Anla (20 Parça) — İçerik & Pedagojik Bütünlük", () => {
  it("contains 20 unique, well-structured multi-sentence passages across A2–C1", () => {
    assert.equal(LISTENING_PASSAGES.length, 20);

    const counts = countPassagesByLevel();
    assert.equal(counts.ALL, 20);
    assert.equal(counts.A2, 4);
    assert.equal(counts.B1, 6);
    assert.equal(counts.B2, 6);
    assert.equal(counts.C1, 4);

    const ids = new Set<string>();
    const correctDistribution = [0, 0, 0];

    for (const p of LISTENING_PASSAGES) {
      assert.ok(!ids.has(p.id), `Tekrarlanan parça ID: ${p.id}`);
      ids.add(p.id);

      assert.ok(
        LISTENING_LEVEL_ORDER.includes(p.level),
        `Geçersiz seviye (${p.id}): ${p.level}`
      );
      assert.ok(
        LISTENING_SKILL_LABELS[p.skill],
        `Geçersiz beceri etiketi (${p.id}): ${p.skill}`
      );
      assert.ok(p.topicTr.trim().length >= 5, `Kısa konu başlığı: ${p.id}`);
      assert.ok(
        p.listeningLensTr.trim().length >= 25,
        `Kısa dinleme ipucu: ${p.id}`
      );
      assert.ok(
        p.teacherNoteTr.trim().length >= 30,
        `Kısa öğretmen notu: ${p.id}`
      );

      // Her parça 3 bağlantılı İngilizce cümle ve doğal Türkçe çeviri içermeli
      assert.equal(
        p.sentences.length,
        3,
        `3 cümle bekleniyordu (${p.id}), bulunan: ${p.sentences.length}`
      );
      for (const s of p.sentences) {
        assert.ok(s.en.trim().length >= 20, `Kısa İngilizce cümle: ${p.id}`);
        assert.ok(s.tr.trim().length >= 20, `Kısa Türkçe çeviri: ${p.id}`);
        assert.ok(
          /[.!?]$/.test(s.en.trim()),
          `İngilizce cümle noktalama ile bitmeli (${p.id}): ${s.en}`
        );
      }

      // Kritik kanıt parçası gerçekten cümlelerden birinde birebir geçmeli
      const hasEvidenceMatch = p.sentences.some((s) =>
        splitSentenceWithEvidence(s.en, p.keyEvidenceEn).some(
          (seg) => seg.highlighted
        )
      );
      assert.ok(
        hasEvidenceMatch,
        `keyEvidenceEn cümlelerden birinde eşleşmiyor (${p.id}): "${p.keyEvidenceEn}"`
      );
      assert.ok(
        joinPassageEnglish(p)
          .toLowerCase()
          .includes(p.keyEvidenceEn.trim().toLowerCase()),
        `keyEvidenceEn birleşik metinde yok (${p.id})`
      );

      // Tam olarak 3 seçenek, özgün metinler, dengeli uzunluklar (uzunluk ipucu yok!)
      assert.equal(p.options.length, 3);
      const optionTexts = new Set(p.options.map((o) => o.textTr.trim()));
      assert.equal(optionTexts.size, 3, `Tekrarlanan seçenek (${p.id})`);

      const lengths = p.options.map((o) => o.textTr.trim().length);
      const minLen = Math.min(...lengths);
      const maxLen = Math.max(...lengths);
      assert.ok(
        maxLen <= minLen * 1.9,
        `Seçenek uzunlukları dengesiz (${p.id}): ${JSON.stringify(lengths)}`
      );

      for (const opt of p.options) {
        assert.ok(
          opt.whyTr.trim().length >= 25,
          `Seçenek öğretmen açıklaması yetersiz (${p.id})`
        );
      }

      assert.ok(
        p.correctIndex === 0 || p.correctIndex === 1 || p.correctIndex === 2
      );
      correctDistribution[p.correctIndex] += 1;
    }

    // Doğru şık dağılımı dengeli olmalı (A/B/C her biri 6–7 kez)
    assert.deepEqual(correctDistribution, [7, 7, 6]);
  });
});

describe("Dinle ve Anla — Değerlendirme, Filtreleme ve Depolama", () => {
  it("evaluates choices accurately and highlights evidence cleanly", () => {
    const first = LISTENING_PASSAGES[0]; // correctIndex === 1
    const right = evaluateListeningChoice(first, 1);
    assert.equal(right.isCorrect, true);
    assert.equal(right.correctIndex, 1);
    assert.ok(right.correctWhyTr.includes("Doğru"));

    const wrong = evaluateListeningChoice(first, 0);
    assert.equal(wrong.isCorrect, false);
    assert.notEqual(wrong.selectedWhyTr, wrong.correctWhyTr);

    const highlighted = splitSentenceWithEvidence(
      first.sentences[2].en,
      first.keyEvidenceEn
    );
    assert.equal(highlighted.filter((s) => s.highlighted).length, 1);
    assert.equal(
      highlighted.map((s) => s.text).join(""),
      first.sentences[2].en
    );
  });

  it("filters by level, parses/sanitizes persisted progress, and computes stats", () => {
    assert.equal(filterListeningPassages("ALL").length, 20);
    assert.equal(filterListeningPassages("A2").length, 4);
    assert.equal(filterListeningPassages("B1").length, 6);
    assert.equal(filterListeningPassages("B2").length, 6);
    assert.equal(filterListeningPassages("C1").length, 4);

    const empty = createEmptyListeningProgress();
    const emptyStats = computeListeningStats(empty);
    assert.equal(emptyStats.totalPassages, 20);
    assert.equal(emptyStats.answeredCount, 0);
    assert.equal(emptyStats.accuracyPct, null);

    const parsed = parseListeningProgress(
      JSON.stringify({
        version: 1,
        records: {
          "lc-01": {
            firstTryCorrect: true,
            lastChoice: 1,
            mastered: true,
            attempts: 1,
            updatedAt: 1700000000000,
          },
          "lc-02": {
            firstTryCorrect: false,
            lastChoice: 0,
            mastered: true,
            attempts: 2,
            updatedAt: 1700000001000,
          },
          "non-existent-id": {
            firstTryCorrect: true,
            lastChoice: 0,
            mastered: true,
            attempts: 1,
            updatedAt: 1700000002000,
          },
          "lc-03": {
            firstTryCorrect: true,
            lastChoice: 99,
            mastered: true,
            attempts: 1,
          },
        },
      })
    );

    assert.deepEqual(Object.keys(parsed.records), ["lc-01", "lc-02"]);
    const stats = computeListeningStats(parsed);
    assert.equal(stats.answeredCount, 2);
    assert.equal(stats.masteredCount, 2);
    assert.equal(stats.firstTryCorrectCount, 1);
    assert.equal(stats.accuracyPct, 50);

    // Bozuk JSON güvenli biçimde boş duruma dönmeli
    assert.equal(
      computeListeningStats(parseListeningProgress("{broken-json")).answeredCount,
      0
    );
  });
});
