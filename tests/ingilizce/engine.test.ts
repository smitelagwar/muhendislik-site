import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  buildDeckSession,
  computeDeckSummaries,
  findSectionStartCursor,
} from "../../src/lib/ingilizce/deck";
import { splitHighlightedExample } from "../../src/lib/ingilizce/highlight";
import {
  filterLexicon,
  normalizeSearchText,
  TRACK_META,
} from "../../src/lib/ingilizce/lexicon-loader";
import {
  isSpeechSupported,
  normalizeSpeechLang,
  selectBestVoice,
} from "../../src/lib/ingilizce/speech";
import {
  applyStatusMutation,
  applyUndoMutation,
  createDefaultDeckCursors,
  DEFAULT_ENGLISH_SETTINGS,
  MAX_UNDO_ENTRIES,
  migrateProgressMap,
  normalizeSettings,
} from "../../src/lib/ingilizce/storage";
import {
  exportProgressJson,
  formatUnknownForClipboard,
  mergeProgressMaps,
  parseProgressJson,
} from "../../src/lib/ingilizce/sync";
import {
  LEXICON_TRACKS,
  normalizeMasteryStatus,
  type LexiconBundle,
  type ProgressRecord,
} from "../../src/lib/ingilizce/types";

const BASE_TIME = Date.UTC(2026, 11, 6, 12, 0, 0);

function makeSampleBundle(): LexiconBundle {
  return {
    v: 1,
    builtAt: "2026-12-06",
    total: 8,
    counts: {
      A1: 4,
      A2: 0,
      B1: 1,
      B2: 0,
      C1: 0,
      C2: 0,
      PV: 1,
      GK: 1,
      ED: 1,
    },
    sections: {
      A1: ["A", "B"],
      A2: [],
      B1: ["A"],
      B2: [],
      C1: [],
      C2: [],
      PV: ["GET Ailesi"],
      GK: ["Günlük Tepki ve Sohbet Kalıpları"],
      ED: ["MAKE Eşdizimleri"],
    },
    items: [
      {
        id: "A1-0001",
        t: "A1",
        c: "0001",
        w: "a",
        tr: "bir (a book: bir kitap)",
        p: "belirleyici",
        s: "A",
      },
      {
        id: "A1-0002",
        t: "A1",
        c: "0002",
        w: "above",
        tr: "yukarıda, üstünde",
        p: "zarf",
        s: "A",
      },
      {
        id: "A1-0003",
        t: "A1",
        c: "0003",
        w: "back",
        tr: "geri, arka",
        p: "isim",
        s: "B",
      },
      {
        id: "A1-0004",
        t: "A1",
        c: "0004",
        w: "book",
        tr: "kitap",
        p: "isim",
        s: "B",
      },
      {
        id: "B1-0001",
        t: "B1",
        c: "0001",
        w: "abandon",
        tr: "terk etmek, bırakmak",
        p: "fiil",
        s: "A",
      },
      {
        id: "PV-001",
        t: "PV",
        c: "PV-001",
        w: "get up",
        tr: "yataktan kalkmak, ayağa kalkmak",
        s: "GET Ailesi",
        pt: "up",
        ex: "I hit snooze three times before I finally got up.",
        ext: "Sonunda yataktan kalkmadan önce alarmı üç kez erteledim.",
        tip: "wake up göz açmak, get up yataktan çıkmaktır.",
      },
      {
        id: "GK-001",
        t: "GK",
        c: "GK-001",
        w: "Fair enough",
        tr: "Haklısın, mantıklı, kabul",
        s: "Günlük Tepki ve Sohbet Kalıpları",
        ex: "Fair enough, let's do Friday instead.",
        ext: "Haklısın, cuma yapalım o zaman.",
        tip: "Doğal onay kalıbı.",
      },
      {
        id: "ED-001",
        t: "ED",
        c: "ED-001",
        w: "make a mistake",
        tr: "hata yapmak (eşdizim öğren)",
        s: "MAKE Eşdizimleri",
        tg: "make-do",
        ex: "Don't worry if you make a mistake.",
        ext: "Hata yaparsan endişelenme.",
        tip: "do a mistake yerine make a mistake.",
      },
    ],
  };
}

test("deck: kuyruk kod sırasını, konumu, bildiklerimi atla ayarını ve harfe atlamayı doğru yönetir", () => {
  const bundle = makeSampleBundle();
  const progress: Record<string, ProgressRecord> = {
    "A1-0001": { id: "A1-0001", status: "biliyorum", updatedAt: BASE_TIME },
    "A1-0002": { id: "A1-0002", status: "bilmiyorum", updatedAt: BASE_TIME },
    "PV-001": { id: "PV-001", status: "bilmiyorum", updatedAt: BASE_TIME },
  };

  // skipKnown açıkken A1-0001 atlanır, kalanlar kod sırasıyla gelir
  const skipped = buildDeckSession(bundle, progress, "A1", 0, true);
  assert.equal(skipped.totalInDeck, 4);
  assert.deepEqual(
    skipped.queue.map((q) => q.item.id),
    ["A1-0002", "A1-0003", "A1-0004"]
  );
  assert.equal(skipped.startIndex, 0);
  assert.equal(skipped.queue[skipped.startIndex].item.id, "A1-0002");

  // Kaydedilmiş konum (cursor=2 -> A1-0003) yenilemeden sonra doğru karta oturur
  const resumed = buildDeckSession(bundle, progress, "A1", 2, true);
  assert.equal(resumed.queue[resumed.startIndex].item.id, "A1-0003");
  assert.equal(resumed.queue[resumed.startIndex].deckIndex, 2);

  // skipKnown kapalıyken tüm A1 kartları kuyruğa girer
  const full = buildDeckSession(bundle, progress, "A1", 0, false);
  assert.deepEqual(
    full.queue.map((q) => q.item.id),
    ["A1-0001", "A1-0002", "A1-0003", "A1-0004"]
  );

  // B harfine atlama doğrudan A1-0003 (deckIndex=2) konumuna gider
  assert.equal(findSectionStartCursor(bundle, "A1", "B"), 2);

  // Bilmediklerim (WEAK) destesi tüm destelerdeki bilmiyorum kartlarını sırayla toplar
  const weak = buildDeckSession(bundle, progress, "WEAK", 0, true);
  assert.deepEqual(
    weak.queue.map((q) => q.item.id),
    ["A1-0002", "PV-001"]
  );

  // Özet sayıları
  const { decks, weakCount } = computeDeckSummaries(bundle, progress);
  const a1Summary = decks.find((d) => d.id === "A1");
  assert.equal(a1Summary?.knownCount, 1);
  assert.equal(a1Summary?.unknownCount, 1);
  assert.equal(a1Summary?.totalCount, 4);
  assert.equal(weakCount, 2);
});

test("legacy migration: emin-degilim ve aktif kayıtları IndexedDB ve JSON okumada kayıpsız eşlenir", () => {
  assert.equal(normalizeMasteryStatus("emin-degilim"), "bilmiyorum");
  assert.equal(normalizeMasteryStatus("aktif"), "biliyorum");
  assert.equal(normalizeMasteryStatus("bilmiyorum"), "bilmiyorum");
  assert.equal(normalizeMasteryStatus("biliyorum"), "biliyorum");
  assert.equal(normalizeMasteryStatus("none"), "none");
  assert.equal(normalizeMasteryStatus("gecersiz"), null);

  const migrated = migrateProgressMap({
    "A1-0001": {
      id: "A1-0001",
      status: "aktif",
      updatedAt: 1000,
      srs: { due: 1, stability: 2, difficulty: 3, reps: 4, lapses: 0, lastReview: 1 },
    },
    "A1-0002": {
      id: "A1-0002",
      status: "emin-degilim",
      updatedAt: 2000,
      note: "tekrar bak",
    },
    "A1-0003": { id: "A1-0003", status: "bilmiyorum", updatedAt: 3000 },
    "A1-0004": { id: "A1-0004", status: "biliyorum", updatedAt: 4000 },
  });

  assert.equal(migrated["A1-0001"].status, "biliyorum");
  assert.equal("srs" in migrated["A1-0001"], false);
  assert.equal(migrated["A1-0002"].status, "bilmiyorum");
  assert.equal(migrated["A1-0002"].note, "tekrar bak");
  assert.equal(migrated["A1-0003"].status, "bilmiyorum");
  assert.equal(migrated["A1-0004"].status, "biliyorum");

  // Eski ayarlarda skipKnown yoksa varsayılan true olmalı
  const normalizedSettings = normalizeSettings({ accent: "en-GB", rate: 0.75 });
  assert.equal(normalizedSettings.skipKnown, true);
  assert.equal(normalizedSettings.accent, "en-GB");
  assert.equal(normalizedSettings.rate, 0.75);
});

test("undo: son 20 işlem saklanır, geri al önceki durum ve deste konumunu eksiksiz döndürür", () => {
  let state = {
    progress: {} as Record<string, ProgressRecord>,
    deckCursor: createDefaultDeckCursors(),
    undoStack: [] as ReturnType<typeof applyStatusMutation>["undoStack"],
  };

  // 25 işlem uygula; stack en fazla 20 kayıt tutmalı
  for (let i = 0; i < 25; i += 1) {
    const id = `A1-${String(i + 1).padStart(4, "0")}`;
    state = applyStatusMutation(
      state,
      id,
      i % 2 === 0 ? "biliyorum" : "bilmiyorum",
      { deckId: "A1", prevCursor: i, nextCursor: i + 1 },
      BASE_TIME + i * 1000
    );
  }

  assert.equal(state.undoStack.length, MAX_UNDO_ENTRIES);
  assert.equal(state.deckCursor.A1, 25);
  assert.equal(state.progress["A1-0025"]?.status, "biliyorum");

  // Bir kez geri al: A1-0025 silinir, konum 24'e döner
  const firstUndo = applyUndoMutation(state);
  assert.equal(firstUndo.undone?.id, "A1-0025");
  assert.equal(firstUndo.nextState.progress["A1-0025"], undefined);
  assert.equal(firstUndo.nextState.deckCursor.A1, 24);

  // Önceden durumu olan kartın üzerine yazıp geri alınca eski durum korunur
  const updatedExisting = applyStatusMutation(
    firstUndo.nextState,
    "A1-0024",
    "biliyorum",
    { deckId: "A1", prevCursor: 23, nextCursor: 24 },
    BASE_TIME + 99999
  );
  assert.equal(updatedExisting.progress["A1-0024"].status, "biliyorum");

  const secondUndo = applyUndoMutation(updatedExisting);
  assert.equal(secondUndo.nextState.progress["A1-0024"].status, "bilmiyorum");
  assert.equal(secondUndo.nextState.deckCursor.A1, 23);
});

test("sync: JSON dışa/içe aktarma, eski v1 yedek uyumu, LWW birleştirme ve bilmediklerimi kopyala", () => {
  const local: Record<string, ProgressRecord> = {
    "A1-0001": { id: "A1-0001", status: "biliyorum", updatedAt: 1000 },
    "A1-0002": { id: "A1-0002", status: "bilmiyorum", updatedAt: 3000 },
  };
  const cursors = { ...createDefaultDeckCursors(), A1: 2 };

  const rawJson = exportProgressJson(local, DEFAULT_ENGLISH_SETTINGS, cursors);
  const parsed = parseProgressJson(rawJson);
  assert.deepEqual(parsed.progress, local);
  assert.equal(parsed.settings?.skipKnown, true);
  assert.equal(parsed.deckCursor?.A1, 2);

  // Eski v1 JSON yedeği (emin-degilim, aktif, srs ve activity alanlarıyla) hatasız okunur
  const legacyJson = JSON.stringify({
    schemaVersion: 1,
    activity: { "2026-12-06": { checked: 5, reviewed: 2 } },
    progress: {
      "A1-0001": { id: "A1-0001", status: "aktif", updatedAt: 2000 },
      "PV-001": {
        id: "PV-001",
        status: "emin-degilim",
        updatedAt: 2500,
        srs: { due: 1, stability: 1, difficulty: 5, reps: 1, lapses: 0, lastReview: 1 },
      },
    },
  });
  const parsedLegacy = parseProgressJson(legacyJson);
  assert.equal(parsedLegacy.progress["A1-0001"].status, "biliyorum");
  assert.equal(parsedLegacy.progress["PV-001"].status, "bilmiyorum");

  // LWW birleştirme
  const { merged, added, updated } = mergeProgressMaps(local, parsedLegacy.progress);
  assert.equal(added, 1);
  assert.equal(updated, 1);
  assert.equal(merged["A1-0001"].status, "biliyorum");
  assert.equal(merged["A1-0001"].updatedAt, 2000);
  assert.equal(merged["A1-0002"].status, "bilmiyorum");
  assert.equal(merged["PV-001"].status, "bilmiyorum");

  // Hatalı JSON ve geçersiz durum Türkçe hata fırlatır
  assert.throws(() => parseProgressJson("{bozuk"), /Geçersiz JSON/);
  assert.throws(
    () => parseProgressJson(JSON.stringify({ schemaVersion: 99, progress: {} })),
    /Desteklenmeyen yedek sürümü/
  );
  assert.throws(
    () =>
      parseProgressJson(
        JSON.stringify({
          schemaVersion: 1,
          progress: {
            "A1-0001": { id: "A1-0001", status: "invalid", updatedAt: 1 },
          },
        })
      ),
    /tanınmayan durum/
  );

  // Bilmediklerimi kopyala biçimi
  const bundle = makeSampleBundle();
  const clip = formatUnknownForClipboard(bundle, merged);
  assert.match(clip, /Bilmediklerim \(2\):/);
  assert.match(clip, /A1-0002 \(above\)/);
  assert.match(clip, /PV-001 \(get up\)/);
  assert.equal(formatUnknownForClipboard(bundle, {}), "");
});

test("highlight: düzensiz fiil ve ayrılabilir phrasal verb vurgulaması korunur", () => {
  const irregular = splitHighlightedExample(
    "I hit snooze three times before I finally got up.",
    "get up"
  );
  assert.equal(irregular?.match, "got up");

  const separable = splitHighlightedExample(
    "He took the whole engine apart yesterday.",
    "take apart"
  );
  assert.equal(separable?.match, "took the whole engine apart");

  const slash = splitHighlightedExample(
    "I usually have a bath before bed.",
    "have a shower/bath"
  );
  assert.equal(slash?.match, "have a bath");
});

test("lexicon-loader & speech: Türkçe arama, 9.452 kayıt performansı ve ses seçimi", () => {
  assert.equal(Object.keys(TRACK_META).length, LEXICON_TRACKS.length);
  assert.equal(normalizeSearchText("Eşdizim"), "esdizim");
  assert.equal(normalizeSearchText("İSTANBUL IŞIK"), "istanbul isik");

  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;
  assert.equal(fullBundle.total, 9452);

  // Arama dizinini ısıt ve hızı ölç
  const firstHit = filterLexicon(fullBundle, {}, {
    deck: "ALL",
    status: "ALL",
    query: "yataktan kalkmak",
  });
  assert.ok(firstHit.some((i) => i.id === "PV-001"));

  const t0 = performance.now();
  const secondHit = filterLexicon(fullBundle, {}, {
    deck: "ED",
    status: "ALL",
    query: "hata",
  });
  const elapsedMs = performance.now() - t0;
  assert.ok(secondHit.some((i) => i.id === "ED-001"));
  assert.ok(
    elapsedMs < 50,
    `9.452 kayıtta hızlı arama bekleniyordu, ${elapsedMs.toFixed(2)}ms sürdü`
  );

  // Ses yardımcıları
  assert.equal(isSpeechSupported(), false);
  assert.equal(normalizeSpeechLang("en_US"), "en-us");
  const fakeVoices = [
    { name: "Compact Fred", lang: "en_US", localService: true, default: false },
    { name: "Google US English", lang: "en-US", localService: false, default: false },
    { name: "Daniel Enhanced", lang: "en_GB", localService: true, default: false },
  ] as unknown as SpeechSynthesisVoice[];
  assert.equal(selectBestVoice(fakeVoices, "en-US")?.name, "Google US English");
  assert.equal(selectBestVoice(fakeVoices, "en-GB")?.name, "Daniel Enhanced");
});
