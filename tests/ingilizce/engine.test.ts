import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  buildDeckSession,
  computeDeckSummaries,
  findSectionStartCursor,
  nextShuffleSeed,
} from "../../src/lib/ingilizce/deck";
import {
  formatTurkishPrompt,
  splitHighlightedExample,
} from "../../src/lib/ingilizce/highlight";
import {
  filterLexicon,
  LEXICON_DATA_REV,
  normalizeSearchText,
  TRACK_META,
} from "../../src/lib/ingilizce/lexicon-loader";
import {
  buildListeningPlan,
  estimateSpeechDurationMs,
  formatTurkishMeaningForSpeech,
  getSpeechSafetyTimeoutMs,
} from "../../src/lib/ingilizce/listening";
import {
  buildClozeDrills,
  getPhraseDna,
  getShortSectionLabel,
  isPhraseTrack,
  parseDialogueTurns,
} from "../../src/lib/ingilizce/phrase-drill";
import {
  detectValidatedAudioMime,
  getNextAlternatingSpeakMode,
  getRateForSpeakMode,
  isSpeechSupported,
  NORMAL_SPEAK_RATE,
  normalizeSpeechLang,
  selectBestVoice,
  SLOW_SPEAK_RATE,
} from "../../src/lib/ingilizce/speech";
import { sanitizeTextForLocalNeural } from "../../src/lib/ingilizce/local-neural-tts";
import {
  ALL_DOWNLOADABLE_LOCAL_NEURAL_VOICES,
  DEFAULT_LOCAL_NEURAL_TR_VOICE,
  DEFAULT_TTS_ENGINE,
  DEFAULT_TTS_VOICE,
  DOWNLOADABLE_LOCAL_NEURAL_VOICES,
  getDefaultVoiceForEngine,
  getPresetVoicesForEngine,
  getVoiceSampleUrl,
  isTtsEngineId,
  LOCAL_NEURAL_TR_VOICES,
  resolveLocalNeuralTurkishVoiceId,
  resolveLocalNeuralVoiceId,
  resolveVoiceForEngine,
  summarizeDownloadedVoices,
  TTS_ENGINES,
} from "../../src/lib/ingilizce/tts-catalog";
import {
  buildSentenceSlides,
  clampSlideIndex,
} from "../../src/lib/ingilizce/sentence-slides";
import {
  analyzeSentenceChunks,
  lookupPhraseChunk,
} from "../../src/lib/ingilizce/phrase-chunks";
import {
  lookupEnglishWord,
  tokenizeTextChunk,
} from "../../src/lib/ingilizce/word-lookup";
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
  isThemeMode,
  resolveEffectiveTheme,
} from "../../src/lib/ingilizce/theme";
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

test("TR → EN: parantez içi İngilizce ipuçları temizlenir, Türkçe açıklamalar korunur", () => {
  assert.equal(formatTurkishPrompt("bir (a book: bir kitap)", "a"), "bir");
  assert.equal(
    formatTurkishPrompt("ile (by bus: otobüsle), yanında", "by"),
    "ile, yanında"
  );
  assert.equal(
    formatTurkishPrompt(
      "üstünde (on the table: masanın üstünde), günlerde (on Monday: pazartesi günü)",
      "on"
    ),
    "üstünde, günlerde"
  );
  assert.equal(
    formatTurkishPrompt("çok miktar, birçoğu (a lot of)", "lot"),
    "çok miktar, birçoğu"
  );
  assert.equal(
    formatTurkishPrompt(
      "de/da (olumsuz cümlede: I don’t either → ben de yapmıyorum)",
      "either"
    ),
    "de/da"
  );
  // Saf Türkçe açıklamalar kesinlikle silinmez
  assert.equal(
    formatTurkishPrompt(
      "yataktan kalkmak, ayağa kalkmak, (birini) uyandırmak",
      "get up"
    ),
    "yataktan kalkmak, ayağa kalkmak, (birini) uyandırmak"
  );
  assert.equal(
    formatTurkishPrompt("atlatmak, üstesinden gelmek (ayrılıktan sonra)", "get over"),
    "atlatmak, üstesinden gelmek (ayrılıktan sonra)"
  );
  assert.equal(formatTurkishPrompt("hamburger", "hamburger"), "hamburger");

  // 9.452 gerçek kayıtta hiç boş metin dönmez
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;
  for (const item of fullBundle.items) {
    const prompt = formatTurkishPrompt(item.tr, item.w);
    assert.ok(prompt.length > 0, `Boş TR istemi oluştu: ${item.id}`);
  }
});

test("shuffle: deterministik karıştırma, skipKnown, WEAK, konum koruma ve geri al", () => {
  const bundle = makeSampleBundle();
  const progress: Record<string, ProgressRecord> = {
    "A1-0001": { id: "A1-0001", status: "biliyorum", updatedAt: BASE_TIME },
    "A1-0002": { id: "A1-0002", status: "bilmiyorum", updatedAt: BASE_TIME },
    "A1-0003": { id: "A1-0003", status: "bilmiyorum", updatedAt: BASE_TIME },
    "PV-001": { id: "PV-001", status: "bilmiyorum", updatedAt: BASE_TIME },
  };

  // Aynı tohum aynı sırayı üretir, bilinenleri atlar, savedCursor'dan bağımsız 0'dan başlar
  const s1 = buildDeckSession(bundle, progress, "A1", 3, true, "shuffle", 42);
  const s2 = buildDeckSession(bundle, progress, "A1", 0, true, "shuffle", 42);
  assert.equal(s1.order, "shuffle");
  assert.equal(s1.startIndex, 0);
  assert.deepEqual(
    s1.queue.map((q) => q.item.id),
    s2.queue.map((q) => q.item.id)
  );
  assert.ok(!s1.queue.some((q) => q.item.id === "A1-0001"));
  assert.equal(s1.queue.length, 3);

  // Karışık sıra (en az 2 elemanlı listede) sıralı diziden farklı olur
  const seqA1 = buildDeckSession(bundle, {}, "A1", 0, false, "sequential");
  const shufA1 = buildDeckSession(bundle, {}, "A1", 0, false, "shuffle", 77);
  assert.equal(shufA1.queue.length, seqA1.queue.length);
  assert.notDeepEqual(
    shufA1.queue.map((q) => q.item.id),
    seqA1.queue.map((q) => q.item.id)
  );

  // WEAK destesi de karıştırılabilir
  const weakShuf = buildDeckSession(bundle, progress, "WEAK", 2, true, "shuffle", 99);
  assert.equal(weakShuf.order, "shuffle");
  assert.equal(weakShuf.startIndex, 0);
  assert.equal(weakShuf.queue.length, 3);
  assert.deepEqual(
    [...weakShuf.queue.map((q) => q.item.id)].sort(),
    ["A1-0002", "A1-0003", "PV-001"]
  );

  // Tek elemanlı veya boş destede sorunsuz çalışır
  const emptyShuf = buildDeckSession(bundle, {}, "A2", 0, true, "shuffle", 5);
  assert.equal(emptyShuf.queue.length, 0);
  assert.equal(emptyShuf.startIndex, 0);
  const singleShuf = buildDeckSession(bundle, {}, "B1", 0, true, "shuffle", 5);
  assert.equal(singleShuf.queue.length, 1);

  // nextShuffleSeed her çağrıda öncekinden farklı pozitif sayı döndürür
  const seedA = nextShuffleSeed(12345);
  assert.ok(seedA > 0);
  assert.notEqual(seedA, 12345);

  // Karışık modda işaretleme sıralı deckCursor'ı bozmaz ve Undo çalışır
  const initialState = {
    progress: {},
    deckCursor: { ...createDefaultDeckCursors(), A1: 2 },
    undoStack: [],
  };
  const afterShuffleMark = applyStatusMutation(
    initialState,
    "A1-0004",
    "biliyorum",
    { deckId: "A1" },
    BASE_TIME
  );
  assert.equal(afterShuffleMark.deckCursor.A1, 2);
  assert.equal(afterShuffleMark.progress["A1-0004"]?.status, "biliyorum");
  assert.equal(afterShuffleMark.undoStack[0]?.deckId, "A1");
  assert.equal(afterShuffleMark.undoStack[0]?.prevCursor, undefined);

  const { nextState: afterUndo, undone } = applyUndoMutation(afterShuffleMark);
  assert.equal(undone?.id, "A1-0004");
  assert.equal(afterUndo.progress["A1-0004"], undefined);
  assert.equal(afterUndo.deckCursor.A1, 2);
});

test("settings & sync: direction ve order ayarları korunur, eski v1 yedeklerle uyumludur", () => {
  assert.equal(DEFAULT_ENGLISH_SETTINGS.direction, "en-tr");
  assert.equal(DEFAULT_ENGLISH_SETTINGS.order, "sequential");

  const normalizedOld = normalizeSettings({ accent: "en-GB" });
  assert.equal(normalizedOld.direction, "en-tr");
  assert.equal(normalizedOld.order, "sequential");

  const normalizedCustom = normalizeSettings({
    direction: "tr-en",
    order: "shuffle",
  });
  assert.equal(normalizedCustom.direction, "tr-en");
  assert.equal(normalizedCustom.order, "shuffle");

  const exported = exportProgressJson(
    {},
    normalizedCustom,
    createDefaultDeckCursors()
  );
  const parsed = parseProgressJson(exported);
  assert.equal(parsed.settings?.direction, "tr-en");
  assert.equal(parsed.settings?.order, "shuffle");
});

test("listening: EN→TR (İngilizce kelime → Türkçe anlam → İngilizce cümle), TR→EN, revealImmediate ve Türkçe temizleme", () => {
  const pvItem = {
    w: "get up",
    tr: "kalkmak; uyanmak (yataktan) / ayağa kalkmak, doğrulmak",
    ex: "I hit snooze three times before I finally got up.",
  };
  const plainItem = { w: "above", tr: "yukarıda, üstünde" };

  assert.equal(
    formatTurkishMeaningForSpeech(pvItem.tr),
    "kalkmak, uyanmak, ayağa kalkmak"
  );
  assert.equal(formatTurkishMeaningForSpeech("geçit (bilişim); giriş kapısı"), "geçit, giriş kapısı");
  assert.equal(formatTurkishMeaningForSpeech(""), "");

  // EN → TR (İngilizce kelime → bekle → aç → Türkçe anlam → İngilizce örnek cümle)
  const enTrWithEx = buildListeningPlan(pvItem, {
    direction: "en-tr",
    revealImmediate: false,
    pauseSec: 2,
    speakTurkish: true,
    speakExample: true,
  });
  assert.deepEqual(enTrWithEx, [
    { type: "speak", text: "get up", phase: "word", lang: "en" },
    { type: "wait", ms: 2000, phase: "think" },
    { type: "reveal" },
    { type: "wait", ms: 260, phase: "gap" },
    {
      type: "speak",
      text: "kalkmak, uyanmak, ayağa kalkmak",
      phase: "meaning",
      lang: "tr",
    },
    { type: "wait", ms: 450, phase: "gap" },
    {
      type: "speak",
      text: "I hit snooze three times before I finally got up.",
      phase: "example",
      lang: "en",
    },
    { type: "wait", ms: 1500, phase: "reveal" },
  ]);

  // EN → TR (örnek cümlesiz, Türkçe anlam okunur)
  const enTrPlain = buildListeningPlan(plainItem, {
    direction: "en-tr",
    revealImmediate: false,
    pauseSec: 3,
    speakTurkish: true,
    speakExample: true,
  });
  assert.deepEqual(enTrPlain, [
    { type: "speak", text: "above", phase: "word", lang: "en" },
    { type: "wait", ms: 3000, phase: "think" },
    { type: "reveal" },
    { type: "wait", ms: 260, phase: "gap" },
    { type: "speak", text: "yukarıda, üstünde", phase: "meaning", lang: "tr" },
    { type: "wait", ms: 1800, phase: "reveal" },
  ]);

  const enTrNoExSpeak = buildListeningPlan(pvItem, {
    direction: "en-tr",
    revealImmediate: false,
    pauseSec: 4,
    speakTurkish: false,
    speakExample: false,
  });
  assert.ok(!enTrNoExSpeak.some((s) => s.type === "speak" && s.phase === "example"));
  assert.ok(!enTrNoExSpeak.some((s) => s.type === "speak" && s.phase === "meaning"));
  assert.deepEqual(enTrNoExSpeak[1], { type: "wait", ms: 4000, phase: "think" });

  // TR → EN: önce Türkçe anlam okunur, sonra bekleme (İngilizce spoiler yok), sonra reveal ve İngilizce
  const trEnPlan = buildListeningPlan(pvItem, {
    direction: "tr-en",
    revealImmediate: false,
    pauseSec: 2,
    speakTurkish: true,
    speakExample: true,
  });
  assert.deepEqual(trEnPlan[0], {
    type: "speak",
    text: "kalkmak, uyanmak, ayağa kalkmak",
    phase: "meaning",
    lang: "tr",
  });
  assert.deepEqual(trEnPlan[1], { type: "wait", ms: 2000, phase: "think" });
  assert.deepEqual(trEnPlan[2], { type: "reveal" });
  assert.deepEqual(trEnPlan[3], {
    type: "speak",
    text: "get up",
    phase: "word",
    lang: "en",
  });
  assert.deepEqual(trEnPlan[5], {
    type: "speak",
    text: "I hit snooze three times before I finally got up.",
    phase: "example",
    lang: "en",
  });

  // revealImmediate: reveal adımı yok; kelime → Türkçe anlam → örnek okunur, sonra beklenir
  const immediatePlan = buildListeningPlan(pvItem, {
    direction: "en-tr",
    revealImmediate: true,
    pauseSec: 3,
    speakTurkish: true,
    speakExample: true,
  });
  assert.ok(!immediatePlan.some((s) => s.type === "reveal"));
  assert.deepEqual(immediatePlan[0], {
    type: "speak",
    text: "get up",
    phase: "word",
    lang: "en",
  });
  assert.deepEqual(immediatePlan[2], {
    type: "speak",
    text: "kalkmak, uyanmak, ayağa kalkmak",
    phase: "meaning",
    lang: "tr",
  });
  assert.deepEqual(immediatePlan[immediatePlan.length - 1], {
    type: "wait",
    ms: 3000,
    phase: "reveal",
  });

  // Tahmini okuma süresi ve güvenlik zaman aşımı sınırları
  const shortEst = estimateSpeechDurationMs("get up", 1);
  const longSlowEst = estimateSpeechDurationMs(
    "I hit snooze three times before I finally got up in the morning.",
    0.75
  );
  assert.ok(shortEst >= 900 && shortEst <= 3600);
  assert.ok(longSlowEst > shortEst && longSlowEst <= 3600);

  const safety = getSpeechSafetyTimeoutMs("get up", 1);
  assert.ok(safety >= 4500 && safety <= 14000);

  // Varsayılan ayarlar: dinleme modu kapalı, Türkçe anlam okuma açık
  assert.equal(DEFAULT_ENGLISH_SETTINGS.listeningMode, false);
  assert.equal(DEFAULT_ENGLISH_SETTINGS.listeningPauseSec, 2);
  assert.equal(DEFAULT_ENGLISH_SETTINGS.listeningSpeakTurkish, true);
  assert.equal(DEFAULT_ENGLISH_SETTINGS.listeningSpeakExample, true);
  assert.equal(
    DEFAULT_ENGLISH_SETTINGS.ttsTurkishVoice,
    DEFAULT_LOCAL_NEURAL_TR_VOICE
  );

  // Eski ayarlardan normalize
  const fromLegacy = normalizeSettings({ accent: "en-US" });
  assert.equal(fromLegacy.listeningMode, false);
  assert.equal(fromLegacy.listeningPauseSec, 2);
  assert.equal(fromLegacy.listeningSpeakTurkish, true);
  assert.equal(fromLegacy.listeningSpeakExample, true);
  assert.equal(fromLegacy.ttsTurkishVoice, DEFAULT_LOCAL_NEURAL_TR_VOICE);

  const customListening = normalizeSettings({
    listeningMode: true,
    listeningPauseSec: 4,
    listeningSpeakExample: false,
  });
  assert.equal(customListening.listeningMode, true);
  assert.equal(customListening.listeningPauseSec, 4);
  assert.equal(customListening.listeningSpeakExample, false);

  const exported = exportProgressJson({}, customListening, createDefaultDeckCursors());
  const parsed = parseProgressJson(exported);
  assert.equal(parsed.settings?.listeningMode, true);
  assert.equal(parsed.settings?.listeningPauseSec, 4);
  assert.equal(parsed.settings?.listeningSpeakExample, false);
});

test("highlight (extended): düzensiz çoğul, sıfat derecesi, kısaltma ve çok kelimeli çoğullar", () => {
  assert.equal(splitHighlightedExample("Two women and three men joined the tour.", "woman")?.match, "women");
  assert.equal(splitHighlightedExample("Brush your teeth twice every day.", "tooth")?.match, "teeth");
  assert.equal(splitHighlightedExample("The children are playing outside.", "child")?.match, "children");
  assert.equal(splitHighlightedExample("Today is much better than yesterday.", "good")?.match, "better");
  assert.equal(splitHighlightedExample("This box is bigger than that one.", "big")?.match, "bigger");
  assert.equal(splitHighlightedExample("She's my best friend from school.", "'s")?.match, "'s");
  assert.equal(splitHighlightedExample("I'm ready to leave now.", "'m")?.match, "'m");
  assert.equal(splitHighlightedExample("We're heading to the ferry pier.", "'re")?.match, "'re");
  assert.equal(splitHighlightedExample("Don't worry, I won't be late!", "will")?.match, "won't");
  assert.equal(splitHighlightedExample("I don't drink coffee at night.", "do")?.match, "don't");
  assert.equal(splitHighlightedExample("She doesn't live near the station.", "do")?.match, "doesn't");
  assert.equal(splitHighlightedExample("We didn't see him yesterday.", "do")?.match, "didn't");
  assert.equal(splitHighlightedExample("He isn't at home right now.", "be")?.match, "isn't");
  assert.equal(splitHighlightedExample("They weren't ready for the trip.", "be")?.match, "weren't");
  assert.equal(splitHighlightedExample("I haven't finished my homework yet.", "have")?.match, "haven't");
  assert.equal(splitHighlightedExample("Everyone sang 'Happy Birthday' together.", "sing")?.match, "sang");
  assert.equal(splitHighlightedExample("Does this cafe take credit cards?", "credit card")?.match, "credit cards");
  assert.equal(splitHighlightedExample("We built three sturdy bookshelves.", "bookshelf")?.match, "bookshelves");
  assert.equal(splitHighlightedExample("Protect yourself from thieves.", "thief")?.match, "thieves");
  assert.equal(splitHighlightedExample("The travelers sought shelter under a tree.", "seek")?.match, "sought");
  assert.equal(
    splitHighlightedExample("At what age did you get your driving licence?", "driver's license/driving licence")?.match,
    "driving licence"
  );
  assert.equal(
    splitHighlightedExample("I go swimming at our neighborhood sports center.", "sports center/sports centre")?.match,
    "sports center"
  );
  assert.equal(
    splitHighlightedExample("I have a penfriend in Japan.", "penfriend/pen friend")?.match,
    "penfriend"
  );
  assert.equal(
    splitHighlightedExample("Did your sister join a hip-hop dance class?", "hip hop/hip-hop/hiphop")?.match,
    "hip-hop"
  );
});

test("A1 multi-examples: 1.166 A1 kaydının tamamı kaliteli cümleler, sorular, vurgular ve arama içerir", () => {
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
  const a1Items = fullBundle.items.filter((it) => it.t === "A1");
  assert.equal(a1Items.length, 1166);

  let totalSentences = 0;
  let highlighted = 0;
  let warnCount = 0;
  let senseCount = 0;
  const seenEx = new Set<string>();

  for (const item of a1Items) {
    assert.ok(item.ex && item.ex.trim().length > 0, `${item.id} ex eksik`);
    assert.ok(item.ext && item.ext.trim().length > 0, `${item.id} ext eksik`);
    const exKey = item.ex.trim().toLowerCase();
    assert.ok(!seenEx.has(exKey), `Tekrarlayan ana örnek cümle: ${item.id} -> ${item.ex}`);
    seenEx.add(exKey);

    assert.ok(!/[()]/.test(item.ex), `${item.id} ex parantez meta-metni içermemeli: ${item.ex}`);
    totalSentences += 1;
    if (splitHighlightedExample(item.ex, item.w)) highlighted += 1;

    assert.ok(Array.isArray(item.exs) && item.exs.length >= 2, `${item.id} en az 2 ek cümle içermeli`);
    assert.ok(
      item.exs.some((e) => e.k === "q" && e.en.includes("?") && e.tr.includes("?")),
      `${item.id} geçerli soru cümlesi içermeli`
    );

    for (const extra of item.exs) {
      assert.ok(extra.en.trim().length > 0 && extra.tr.trim().length > 0, `${item.id} boş ek cümle`);
      assert.ok(!/[()]/.test(extra.en), `${item.id} ek cümle parantez meta-metni içermemeli: ${extra.en}`);
      if (extra.k === "warn") {
        warnCount += 1;
        assert.ok(extra.n && extra.n.trim().length > 0, `${item.id} warn notu eksik`);
      }
      if (extra.k === "sense") {
        senseCount += 1;
        assert.ok(extra.l && extra.l.trim().length > 0, `${item.id} sense etiketi eksik`);
      }
      totalSentences += 1;
      if (splitHighlightedExample(extra.en, item.w)) highlighted += 1;
    }
  }

  assert.equal(highlighted, totalSentences, `Tüm A1 cümlelerinde hedef kelime vurgulanmalı (${highlighted}/${totalSentences})`);
  assert.ok(warnCount >= 450, `Yeterli dikkat cümlesi bekleniyordu, gelen: ${warnCount}`);
  assert.ok(senseCount >= 300, `Yeterli farklı anlam cümlesi bekleniyordu, gelen: ${senseCount}`);
  assert.ok(LEXICON_DATA_REV.trim().length > 0, "LEXICON_DATA_REV cache-bust sürümü tanımlı olmalı");

  // Temel çok anlamlı ve gramer kelimeleri zengin cümle kapsamına sahip olmalı
  for (const richId of ["A1-0001", "A1-0010", "A1-0408", "A1-0512", "A1-0980"]) {
    const rich = a1Items.find((i) => i.id === richId);
    assert.ok(rich, `${richId} bulunamadı`);
    assert.ok(
      (rich.exs?.length ?? 0) >= 4,
      `${richId} (${rich.w}) en az 5 toplam cümle (1 ana + 4 ek) içermeli, mevcut: ${1 + (rich.exs?.length ?? 0)}`
    );
  }

  // Ek cümleler (exs) arama dizinine dahil olmalı
  const senseSearch = filterLexicon(fullBundle, {}, {
    deck: "A1",
    status: "ALL",
    query: "tabelada",
  });
  assert.ok(senseSearch.some((i) => i.w === "say"), "exs içindeki Türkçe cümle aramada bulunmalı");
});

test("A2 multi-examples: 1.238 A2 kaydının tamamı kaliteli cümleler, sorular, vurgular ve arama içerir", () => {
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
  const a2Items = fullBundle.items.filter((it) => it.t === "A2");
  assert.equal(a2Items.length, 1238);

  let totalSentences = 0;
  let highlighted = 0;
  let warnCount = 0;
  let senseCount = 0;
  const seenEx = new Set<string>();

  for (const item of a2Items) {
    assert.ok(item.ex && item.ex.trim().length > 0, `${item.id} ex eksik`);
    assert.ok(item.ext && item.ext.trim().length > 0, `${item.id} ext eksik`);
    const exKey = item.ex.trim().toLowerCase();
    assert.ok(!seenEx.has(exKey), `Tekrarlayan A2 ana örnek cümle: ${item.id} -> ${item.ex}`);
    seenEx.add(exKey);

    assert.ok(!/[()]/.test(item.ex), `${item.id} ex parantez meta-metni içermemeli: ${item.ex}`);
    totalSentences += 1;
    if (splitHighlightedExample(item.ex, item.w)) highlighted += 1;

    assert.ok(Array.isArray(item.exs) && item.exs.length >= 2, `${item.id} en az 2 ek cümle içermeli`);
    assert.ok(
      item.exs.some((e) => e.k === "q" && e.en.includes("?") && e.tr.includes("?")),
      `${item.id} geçerli soru cümlesi içermeli`
    );

    for (const extra of item.exs) {
      assert.ok(extra.en.trim().length > 0 && extra.tr.trim().length > 0, `${item.id} boş ek cümle`);
      assert.ok(!/[()]/.test(extra.en), `${item.id} ek cümle parantez meta-metni içermemeli: ${extra.en}`);
      assert.ok(!/\?\s*—/.test(extra.en), `${item.id} iki konuşmacılı Q&A diyaloğu içermemeli: ${extra.en}`);
      assert.equal(
        extra.en.trim().endsWith("?"),
        extra.tr.trim().endsWith("?"),
        `${item.id} EN/TR soru işareti uyuşmazlığı: ${extra.en} | ${extra.tr}`
      );
      if (extra.k === "warn") {
        warnCount += 1;
        assert.ok(extra.n && extra.n.trim().length > 0, `${item.id} warn notu eksik`);
      }
      if (extra.k === "sense") {
        senseCount += 1;
        assert.ok(extra.l && extra.l.trim().length > 0, `${item.id} sense etiketi eksik`);
      }
      totalSentences += 1;
      if (splitHighlightedExample(extra.en, item.w)) highlighted += 1;
    }
  }

  assert.equal(highlighted, totalSentences, `Tüm A2 cümlelerinde hedef kelime vurgulanmalı (${highlighted}/${totalSentences})`);
  assert.ok(warnCount >= 360, `Yeterli A2 dikkat cümlesi bekleniyordu, gelen: ${warnCount}`);
  assert.ok(senseCount >= 480, `Yeterli A2 farklı anlam cümlesi bekleniyordu, gelen: ${senseCount}`);

  // 'lie' düzenli geçmiş zamanı ('lied') da doğru vurgulanmalı
  assert.equal(splitHighlightedExample("He lied about his age.", "lie")?.match, "lied");

  // Çok anlamlı ve temel A2 gramer kelimeleri zengin cümle kapsamına sahip olmalı
  for (const richId of [
    "A2-0008",
    "A2-0377",
    "A2-0609",
    "A2-0624",
    "A2-0628",
    "A2-0745",
    "A2-0750",
    "A2-0755",
    "A2-0757",
    "A2-0861",
    "A2-0991",
    "A2-1214",
    "A2-1227",
  ]) {
    const rich = a2Items.find((i) => i.id === richId);
    assert.ok(rich, `${richId} bulunamadı`);
    assert.ok(
      (rich.exs?.length ?? 0) >= 4,
      `${richId} (${rich.w}) en az 5 toplam cümle (1 ana + 4 ek) içermeli, mevcut: ${1 + (rich.exs?.length ?? 0)}`
    );
  }

  // A2 ek cümleleri (exs) arama dizinine dahil olmalı
  const a2SenseSearch = filterLexicon(fullBundle, {}, {
    deck: "A2",
    status: "ALL",
    query: "iskambil destesi",
  });
  assert.ok(a2SenseSearch.some((i) => i.w === "pack"), "A2 exs içindeki Türkçe anlam aramada bulunmalı");
});

test("B1 multi-examples: 2.134 B1 kaydının tamamı kaliteli cümleler, sorular, vurgular ve arama içerir", () => {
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
  const b1Items = fullBundle.items.filter((it) => it.t === "B1");
  assert.equal(b1Items.length, 2134);

  // B1 ile eklenen highlight yetenekleri (düzensizler, Latince/Yunanca çoğullar, tireli çoğullar, slash kısaltmaları, used to)
  assert.equal(splitHighlightedExample("A golden opportunity arose yesterday.", "arise")?.match, "arose");
  assert.equal(splitHighlightedExample("Meteorologists study extreme weather phenomena.", "phenomenon")?.match, "phenomena");
  assert.equal(splitHighlightedExample("The university updates its engineering curricula regularly.", "curriculum")?.match, "curricula");
  assert.equal(splitHighlightedExample("Social media transformed newsrooms overnight.", "medium")?.match, "media");
  assert.equal(splitHighlightedExample("Two independent lab analyses confirmed the reading.", "analysis")?.match, "analyses");
  assert.equal(splitHighlightedExample("She underwent minor shoulder surgery.", "undergo")?.match, "underwent");
  assert.equal(splitHighlightedExample("Did you use to live near the station?", "used to")?.match, "use to");
  assert.equal(splitHighlightedExample("She preferred a face-to-face interview.", "face to face")?.match, "face-to-face");
  assert.equal(splitHighlightedExample("Local film-makers gathered at the workshop.", "film-maker")?.match, "film-makers");
  assert.equal(
    splitHighlightedExample("A single modal can soften a command.", "modal verb/modal")?.match,
    "modal"
  );
  assert.equal(
    splitHighlightedExample("Drop off your bag at the check-in desk.", "check-in counter/check-in desk/check-in")?.match,
    "check-in desk"
  );

  // A1 + A2 ana örnek cümleleriyle çapraz kopya olmamalı
  const otherEx = new Set<string>();
  for (const it of fullBundle.items) {
    if (it.t !== "B1" && it.ex) {
      otherEx.add(it.ex.trim().toLowerCase());
    }
  }

  let totalSentences = 0;
  let highlighted = 0;
  let warnCount = 0;
  let senseCount = 0;
  const seenEx = new Set<string>();

  for (const item of b1Items) {
    assert.ok(item.ex && item.ex.trim().length > 0, `${item.id} ex eksik`);
    assert.ok(item.ext && item.ext.trim().length > 0, `${item.id} ext eksik`);
    const exKey = item.ex.trim().toLowerCase();
    assert.ok(!seenEx.has(exKey), `Tekrarlayan B1 ana örnek cümle: ${item.id} -> ${item.ex}`);
    assert.ok(!otherEx.has(exKey), `Diğer desteyle çakışan B1 ana örnek cümle: ${item.id} -> ${item.ex}`);
    seenEx.add(exKey);

    assert.ok(!/[()]/.test(item.ex), `${item.id} ex parantez meta-metni içermemeli: ${item.ex}`);
    assert.equal(
      item.ex.trim().endsWith("?"),
      item.ext.trim().endsWith("?"),
      `${item.id} ana cümle EN/TR soru işareti uyuşmazlığı`
    );
    totalSentences += 1;
    if (splitHighlightedExample(item.ex, item.w)) highlighted += 1;

    assert.ok(Array.isArray(item.exs) && item.exs.length >= 2, `${item.id} en az 2 ek cümle içermeli`);
    assert.ok(
      item.exs.some((e) => e.k === "q" && e.en.includes("?") && e.tr.includes("?")),
      `${item.id} geçerli soru cümlesi içermeli`
    );

    for (const extra of item.exs) {
      assert.ok(extra.en.trim().length > 0 && extra.tr.trim().length > 0, `${item.id} boş ek cümle`);
      assert.ok(!/[()]/.test(extra.en), `${item.id} ek cümle parantez meta-metni içermemeli: ${extra.en}`);
      assert.ok(!/\?\s*—/.test(extra.en), `${item.id} iki konuşmacılı Q&A diyaloğu içermemeli: ${extra.en}`);
      assert.ok(!/\?.*\?/.test(extra.en), `${item.id} çift soru içermemeli: ${extra.en}`);
      assert.equal(
        extra.en.trim().endsWith("?"),
        extra.tr.trim().endsWith("?"),
        `${item.id} EN/TR soru işareti uyuşmazlığı: ${extra.en} | ${extra.tr}`
      );
      if (extra.k === "warn") {
        warnCount += 1;
        assert.ok(extra.n && extra.n.trim().length > 0, `${item.id} warn notu eksik`);
      }
      if (extra.k === "sense") {
        senseCount += 1;
        assert.ok(extra.l && extra.l.trim().length > 0, `${item.id} sense etiketi eksik`);
      }
      totalSentences += 1;
      if (splitHighlightedExample(extra.en, item.w)) highlighted += 1;
    }
  }

  assert.equal(highlighted, totalSentences, `Tüm B1 cümlelerinde hedef kelime vurgulanmalı (${highlighted}/${totalSentences})`);
  assert.ok(totalSentences >= 6800, `Derinleştirilmiş B1 toplam cümle sayısı >= 6800 bekleniyordu, gelen: ${totalSentences}`);
  assert.ok(warnCount >= 640, `Yeterli B1 dikkat cümlesi bekleniyordu, gelen: ${warnCount}`);
  assert.ok(senseCount >= 1180, `Yeterli B1 farklı anlam cümlesi bekleniyordu, gelen: ${senseCount}`);

  // Çok anlamlı ve temel B1 gramer kelimeleri zengin (6–8 cümlelik) kapsama sahip olmalı
  const chargeItem = b1Items.find((i) => i.id === "B1-0313");
  assert.ok(chargeItem && 1 + (chargeItem.exs?.length ?? 0) >= 8, "B1-0313 (charge) en az 8 toplam cümle içermeli");

  for (const richId of ["B1-0184", "B1-0529", "B1-0623", "B1-1569", "B1-1638", "B1-2039", "B1-2088", "B1-2103", "B1-2124"]) {
    const rich = b1Items.find((i) => i.id === richId);
    assert.ok(rich, `${richId} bulunamadı`);
    assert.ok(
      1 + (rich.exs?.length ?? 0) >= 6,
      `${richId} (${rich.w}) en az 6 toplam cümle içermeli, mevcut: ${1 + (rich.exs?.length ?? 0)}`
    );
  }

  // B1 ek cümleleri (exs) arama dizinine dahil olmalı
  const b1SenseSearch = filterLexicon(fullBundle, {}, {
    deck: "B1",
    status: "ALL",
    query: "podyumu",
  });
  assert.ok(b1SenseSearch.some((i) => i.w === "runway"), "B1 exs içindeki Türkçe anlam aramada bulunmalı");
});

test("B2 multi-examples: 2.417 B2 kaydının tamamı kaliteli cümleler, sorular, vurgular ve arama içerir", () => {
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
  const b2Items = fullBundle.items.filter((it) => it.t === "B2");
  assert.equal(b2Items.length, 2417);

  // B2 ile eklenen highlight yetenekleri (düzensiz çekimler, -in-law çoğulları, aksanlı isimler, -eing koruyan fiiller)
  assert.equal(splitHighlightedExample("Members are tiptoeing around the shortage.", "tiptoe")?.match, "tiptoeing");
  assert.equal(splitHighlightedExample("The publisher quietly withdrew the edition.", "withdraw")?.match, "withdrew");
  assert.equal(splitHighlightedExample("Reintroducing gray wolves restored riverbanks.", "wolf")?.match, "wolves");
  assert.equal(splitHighlightedExample("My brothers-in-law helped us move.", "brother-in-law")?.match, "brothers-in-law");
  assert.equal(splitHighlightedExample("Neighborhood cybercafés stayed open late.", "cybercafé")?.match, "cybercafés");
  assert.equal(splitHighlightedExample("Village weavers wove crimson wool.", "weave")?.match, "wove");

  // Diğer destelerin ana örnek cümleleriyle çapraz kopya olmamalı
  const otherEx = new Set<string>();
  for (const it of fullBundle.items) {
    if (it.t !== "B2" && it.ex) {
      otherEx.add(it.ex.trim().toLowerCase());
    }
  }

  let totalSentences = 0;
  let highlighted = 0;
  let warnCount = 0;
  let senseCount = 0;
  const seenEx = new Set<string>();

  for (const item of b2Items) {
    assert.ok(item.ex && item.ex.trim().length > 0, `${item.id} ex eksik`);
    assert.ok(item.ext && item.ext.trim().length > 0, `${item.id} ext eksik`);
    const exKey = item.ex.trim().toLowerCase();
    assert.ok(!seenEx.has(exKey), `Tekrarlayan B2 ana örnek cümle: ${item.id} -> ${item.ex}`);
    assert.ok(!otherEx.has(exKey), `Diğer desteyle çakışan B2 ana örnek cümle: ${item.id} -> ${item.ex}`);
    seenEx.add(exKey);

    assert.ok(!/[()]/.test(item.ex), `${item.id} ex parantez meta-metni içermemeli: ${item.ex}`);
    assert.ok(!/\?/.test(item.ex), `${item.id} ana örnek cümle soru olmamalı: ${item.ex}`);
    assert.equal(
      item.ex.trim().endsWith("?"),
      item.ext.trim().endsWith("?"),
      `${item.id} ana cümle EN/TR soru işareti uyuşmazlığı`
    );
    totalSentences += 1;
    if (splitHighlightedExample(item.ex, item.w)) highlighted += 1;

    assert.ok(Array.isArray(item.exs) && item.exs.length >= 2, `${item.id} en az 2 ek cümle içermeli`);
    assert.ok(
      item.exs.some((e) => e.k === "q" && e.en.includes("?") && e.tr.includes("?")),
      `${item.id} geçerli soru cümlesi içermeli`
    );

    let itemHasSense = false;
    for (const extra of item.exs) {
      assert.ok(extra.en.trim().length > 0 && extra.tr.trim().length > 0, `${item.id} boş ek cümle`);
      assert.ok(!/[()]/.test(extra.en), `${item.id} ek cümle parantez meta-metni içermemeli: ${extra.en}`);
      assert.ok(!/\?\s*—/.test(extra.en), `${item.id} iki konuşmacılı Q&A diyaloğu içermemeli: ${extra.en}`);
      assert.ok(!/\?.*\?/.test(extra.en), `${item.id} çift soru içermemeli: ${extra.en}`);
      if (extra.k !== "q") {
        assert.ok(!/\?/.test(extra.en), `${item.id} (${extra.k}) soru işareti içermemeli: ${extra.en}`);
      }
      assert.equal(
        extra.en.trim().endsWith("?"),
        extra.tr.trim().endsWith("?"),
        `${item.id} EN/TR soru işareti uyuşmazlığı: ${extra.en} | ${extra.tr}`
      );
      if (extra.k === "warn") {
        warnCount += 1;
        assert.ok(extra.n && extra.n.trim().length > 0, `${item.id} warn notu eksik`);
      }
      if (extra.k === "sense") {
        senseCount += 1;
        itemHasSense = true;
        assert.ok(extra.l && extra.l.trim().length > 0, `${item.id} sense etiketi eksik`);
      }
      totalSentences += 1;
      if (splitHighlightedExample(extra.en, item.w)) highlighted += 1;
    }

    if (item.p && item.p.includes("/")) {
      assert.ok(itemHasSense, `Çok türlü B2 kaydı (${item.id} ${item.w} — ${item.p}) en az 1 sense cümlesi içermeli`);
    }
  }

  assert.equal(highlighted, totalSentences, `Tüm B2 cümlelerinde hedef kelime vurgulanmalı (${highlighted}/${totalSentences})`);
  assert.ok(totalSentences >= 7800, `Derinleştirilmiş B2 toplam cümle sayısı >= 7800 bekleniyordu, gelen: ${totalSentences}`);
  assert.ok(warnCount >= 660, `Yeterli B2 dikkat cümlesi bekleniyordu, gelen: ${warnCount}`);
  assert.ok(senseCount >= 1110, `Yeterli B2 farklı anlam cümlesi bekleniyordu, gelen: ${senseCount}`);

  // Çok anlamlı ve temel B2 kelimeleri zengin (6–8 cümlelik) kapsama sahip olmalı
  for (const ultraRichId of ["B2-0284", "B2-1570"]) {
    const rich = b2Items.find((i) => i.id === ultraRichId);
    assert.ok(rich && 1 + (rich.exs?.length ?? 0) >= 8, `${ultraRichId} en az 8 toplam cümle içermeli`);
  }
  for (const richId of [
    "B2-0318",
    "B2-0463",
    "B2-0500",
    "B2-0923",
    "B2-1369",
    "B2-1948",
    "B2-1978",
    "B2-2034",
    "B2-2050",
    "B2-2093",
    "B2-2208",
  ]) {
    const rich = b2Items.find((i) => i.id === richId);
    assert.ok(rich, `${richId} bulunamadı`);
    assert.ok(
      1 + (rich.exs?.length ?? 0) >= 6,
      `${richId} (${rich.w}) en az 6 toplam cümle içermeli, mevcut: ${1 + (rich.exs?.length ?? 0)}`
    );
  }

  // B2 ek cümleleri (exs) arama dizinine dahil olmalı
  const b2SenseSearch = filterLexicon(fullBundle, {}, {
    deck: "B2",
    status: "ALL",
    query: "asansör sunumlarını",
  });
  assert.ok(b2SenseSearch.some((i) => i.w === "pitch"), "B2 exs içindeki Türkçe anlam aramada bulunmalı");
});

test("C1 multi-examples: 913 C1 kaydının tamamı kaliteli cümleler, sorular, vurgular ve arama içerir", () => {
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
  const c1Items = fullBundle.items.filter((it) => it.t === "C1");
  assert.equal(c1Items.length, 913);

  // C1 ile eklenen highlight yetenekleri (oversee düzensiz çekimleri, -eeing koruma, qu- CVC çiftleme)
  assert.equal(
    splitHighlightedExample("She is currently overseeing the digitization of glass slides.", "oversee")?.match,
    "overseeing"
  );
  assert.equal(
    splitHighlightedExample("The director oversaw three regional clinics.", "oversee")?.match,
    "oversaw"
  );
  assert.equal(
    splitHighlightedExample("The pianist quipped that stubbornness helps.", "quip")?.match,
    "quipped"
  );
  assert.equal(
    splitHighlightedExample("Both committees are agreeing on the new timeline.", "agree")?.match,
    "agreeing"
  );
  assert.equal(
    splitHighlightedExample("A noisy flock of wild geese glided down onto the misty reed beds.", "goose")?.match,
    "geese"
  );
  assert.equal(
    splitHighlightedExample("Licensed midwives have played a growing role in maternity care.", "midwife")?.match,
    "midwives"
  );

  // Diğer destelerin ana örnek cümleleriyle çapraz kopya olmamalı
  const otherEx = new Set<string>();
  for (const it of fullBundle.items) {
    if (it.t !== "C1" && it.ex) {
      otherEx.add(it.ex.trim().toLowerCase());
    }
  }

  let totalSentences = 0;
  let highlighted = 0;
  let warnCount = 0;
  let senseCount = 0;
  const seenEx = new Set<string>();
  const seenAllC1 = new Set<string>();
  const terminalPunct = /[.!?""”']$/;

  for (const item of c1Items) {
    assert.ok(item.ex && item.ex.trim().length > 0, `${item.id} ex eksik`);
    assert.ok(item.ext && item.ext.trim().length > 0, `${item.id} ext eksik`);
    const exKey = item.ex.trim().toLowerCase();
    assert.ok(!seenEx.has(exKey), `Tekrarlayan C1 ana örnek cümle: ${item.id} -> ${item.ex}`);
    assert.ok(!otherEx.has(exKey), `Diğer desteyle çakışan C1 ana örnek cümle: ${item.id} -> ${item.ex}`);
    assert.ok(!seenAllC1.has(exKey), `C1 içinde genel tekrar eden cümle: ${item.id} -> ${item.ex}`);
    seenEx.add(exKey);
    seenAllC1.add(exKey);

    assert.ok(!/[()]/.test(item.ex), `${item.id} ex parantez meta-metni içermemeli: ${item.ex}`);
    assert.ok(!/\?/.test(item.ex), `${item.id} ana örnek cümle soru olmamalı: ${item.ex}`);
    assert.ok(terminalPunct.test(item.ex.trim()), `${item.id} ex bitiş noktalaması eksik: ${item.ex}`);
    assert.ok(terminalPunct.test(item.ext.trim()), `${item.id} ext bitiş noktalaması eksik: ${item.ext}`);
    assert.equal(
      item.ex.trim().endsWith("?"),
      item.ext.trim().endsWith("?"),
      `${item.id} ana cümle EN/TR soru işareti uyuşmazlığı`
    );
    totalSentences += 1;
    if (splitHighlightedExample(item.ex, item.w)) highlighted += 1;

    assert.ok(Array.isArray(item.exs) && item.exs.length >= 2, `${item.id} en az 2 ek cümle içermeli`);
    assert.ok(
      item.exs.some((e) => e.k === "q" && e.en.includes("?") && e.tr.includes("?")),
      `${item.id} geçerli soru cümlesi içermeli`
    );

    let itemHasSense = false;
    for (const extra of item.exs) {
      assert.ok(extra.en.trim().length > 0 && extra.tr.trim().length > 0, `${item.id} boş ek cümle`);
      const extraKey = extra.en.trim().toLowerCase();
      assert.ok(!seenAllC1.has(extraKey), `C1 içinde tekrar eden ek cümle: ${item.id} -> ${extra.en}`);
      seenAllC1.add(extraKey);

      assert.ok(!/[()]/.test(extra.en), `${item.id} ek cümle parantez meta-metni içermemeli: ${extra.en}`);
      assert.ok(!/\?\s*—/.test(extra.en), `${item.id} iki konuşmacılı Q&A diyaloğu içermemeli: ${extra.en}`);
      assert.ok(!/\?.*\?/.test(extra.en), `${item.id} çift soru içermemeli: ${extra.en}`);
      assert.ok(terminalPunct.test(extra.en.trim()), `${item.id} ek en bitiş noktalaması eksik: ${extra.en}`);
      assert.ok(terminalPunct.test(extra.tr.trim()), `${item.id} ek tr bitiş noktalaması eksik: ${extra.tr}`);
      if (extra.k !== "q") {
        assert.ok(!/\?/.test(extra.en), `${item.id} (${extra.k}) soru işareti içermemeli: ${extra.en}`);
      }
      assert.equal(
        extra.en.trim().endsWith("?"),
        extra.tr.trim().endsWith("?"),
        `${item.id} EN/TR soru işareti uyuşmazlığı: ${extra.en} | ${extra.tr}`
      );
      if (extra.k === "warn") {
        warnCount += 1;
        assert.ok(extra.l && extra.l.trim().length > 0, `${item.id} warn etiketi eksik`);
        assert.ok(extra.n && extra.n.trim().length > 0, `${item.id} warn notu eksik`);
      }
      if (extra.k === "sense") {
        senseCount += 1;
        itemHasSense = true;
        assert.ok(extra.l && extra.l.trim().length > 0, `${item.id} sense etiketi eksik`);
      }
      totalSentences += 1;
      if (splitHighlightedExample(extra.en, item.w)) highlighted += 1;
    }

    if (item.p && item.p.includes("/")) {
      assert.ok(itemHasSense, `Çok türlü C1 kaydı (${item.id} ${item.w} — ${item.p}) en az 1 sense cümlesi içermeli`);
    }
  }

  assert.equal(highlighted, totalSentences, `Tüm C1 cümlelerinde hedef kelime vurgulanmalı (${highlighted}/${totalSentences})`);
  assert.ok(totalSentences >= 3040, `C1 toplam cümle sayısı >= 3040 bekleniyordu, gelen: ${totalSentences}`);
  assert.ok(warnCount >= 295, `Yeterli C1 dikkat cümlesi bekleniyordu, gelen: ${warnCount}`);
  assert.ok(senseCount >= 420, `Yeterli C1 farklı anlam cümlesi bekleniyordu, gelen: ${senseCount}`);

  // Kritik C1 gramer/tuzak kelimeleri dikkat (warn) kartı içermeli
  for (const warnId of ["C1-0003", "C1-0142", "C1-0183", "C1-0527", "C1-0634", "C1-0725", "C1-0813"]) {
    const it = c1Items.find((i) => i.id === warnId);
    assert.ok(it, `${warnId} bulunamadı`);
    assert.ok(
      it.exs?.some((e) => e.k === "warn" && e.n && e.n.trim().length > 0),
      `${warnId} (${it.w}) gramer/kullanım dikkat kartı içermeli`
    );
  }

  // C1-0634 quirky kartında yapay "quirkies" kullanımı olmamalı
  const quirkyItem = c1Items.find((i) => i.id === "C1-0634");
  assert.ok(quirkyItem, "C1-0634 bulunamadı");
  const quirkyAllEn = [quirkyItem.ex ?? "", ...(quirkyItem.exs?.map((e) => e.en) ?? [])].join(" ").toLowerCase();
  assert.ok(!quirkyAllEn.includes("quirkies"), "C1-0634 doğal olmayan 'quirkies' biçimini içermemeli");

  // En zengin çok anlamlı C1 kelimeleri 8 toplam cümle içermeli
  for (const ultraRichId of ["C1-0126", "C1-0373", "C1-0739"]) {
    const rich = c1Items.find((i) => i.id === ultraRichId);
    assert.ok(rich, `${ultraRichId} bulunamadı`);
    assert.ok(
      1 + (rich.exs?.length ?? 0) >= 8,
      `${ultraRichId} (${rich.w}) en az 8 toplam cümle içermeli, mevcut: ${1 + (rich.exs?.length ?? 0)}`
    );
  }

  // Çok anlamlı zengin C1 kelimeleri en az 6 toplam cümle içermeli
  for (const richId of [
    "C1-0058",
    "C1-0080",
    "C1-0104",
    "C1-0145",
    "C1-0316",
    "C1-0332",
    "C1-0362",
    "C1-0464",
    "C1-0485",
    "C1-0579",
    "C1-0587",
    "C1-0616",
    "C1-0669",
    "C1-0775",
  ]) {
    const rich = c1Items.find((i) => i.id === richId);
    assert.ok(rich, `${richId} bulunamadı`);
    assert.ok(
      1 + (rich.exs?.length ?? 0) >= 6,
      `${richId} (${rich.w}) en az 6 toplam cümle içermeli, mevcut: ${1 + (rich.exs?.length ?? 0)}`
    );
  }

  // C1 ek cümleleri (exs) arama dizinine dahil olmalı
  const c1SenseSearch = filterLexicon(fullBundle, {}, {
    deck: "C1",
    status: "ALL",
    query: "soğukkanlılığı",
  });
  assert.ok(c1SenseSearch.some((i) => i.w === "accustomed"), "C1 exs içindeki Türkçe anlam aramada bulunmalı");

  const c1IdiomSearch = filterLexicon(fullBundle, {}, {
    deck: "C1",
    status: "ALL",
    query: "saman çöpüne",
  });
  assert.ok(c1IdiomSearch.some((i) => i.w === "clutch"), "C1 zenginleştirilmiş deyim aramada bulunmalı");
});

test("C2 multi-examples: 873 C2 kaydının tamamı kaliteli cümleler, sorular, vurgular ve arama içerir", () => {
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
  const c2Items = fullBundle.items.filter((it) => it.t === "C2");
  assert.equal(c2Items.length, 873);

  // C2 ile eklenen highlight yetenekleri (frolicked, interwoven, overlaid, portent, sheaves, singeing, syntheses, vortices)
  assert.equal(
    splitHighlightedExample("Young river otters frolicked joyfully along the mossy waterfall pool.", "frolic")?.match,
    "frolicked"
  );
  assert.equal(
    splitHighlightedExample("Culinary traditions across the eastern Mediterranean have been deeply interwoven.", "interweave")?.match,
    "interwoven"
  );
  assert.equal(
    splitHighlightedExample("The meteorologist overlaid live radar precipitation onto the satellite map.", "overlay")?.match,
    "overlaid"
  );
  assert.equal(
    splitHighlightedExample("Ancient chroniclers viewed a sudden solar eclipse as a grim portent of war.", "porten")?.match,
    "portent"
  );
  assert.equal(
    splitHighlightedExample("Before combine harvesters, farmhands tied cut wheat into golden sheaves.", "sheaf")?.match,
    "sheaves"
  );
  assert.equal(
    splitHighlightedExample("Keep the parchment well clear of the candle flame to avoid singeing the edges.", "singe")?.match,
    "singeing"
  );
  assert.equal(
    splitHighlightedExample("Can two rival historical syntheses both be valid?", "synthesis")?.match,
    "syntheses"
  );
  assert.equal(
    splitHighlightedExample("Aircraft wingtips generate swirling air vortices.", "vortex")?.match,
    "vortices"
  );
  assert.equal(
    splitHighlightedExample("The actor ad-libbed his most memorable line after forgetting the original script.", "ad lib")?.match,
    "ad-libbed"
  );
  assert.equal(
    splitHighlightedExample("Small temperature shifts can upset delicate chemical equilibria inside living cells.", "equilibrium")?.match,
    "equilibria"
  );
  assert.equal(
    splitHighlightedExample("An indiscreet remark at the reception leaked the merger before markets closed.", "indiscrete")?.match,
    "indiscreet"
  );
  assert.equal(
    splitHighlightedExample("Volunteer nurses ministered to the stranded hikers throughout the stormy night.", "minster")?.match,
    "ministered"
  );

  // Diğer destelerin ana örnek cümleleriyle çapraz kopya olmamalı
  const otherEx = new Set<string>();
  for (const it of fullBundle.items) {
    if (it.t !== "C2" && it.ex) {
      otherEx.add(it.ex.trim().toLowerCase());
    }
  }

  let totalSentences = 0;
  let highlighted = 0;
  let warnCount = 0;
  let senseCount = 0;
  const seenEx = new Set<string>();
  const seenAllC2 = new Set<string>();
  const terminalPunct = /[.!?""”']$/;

  for (const item of c2Items) {
    assert.ok(item.ex && item.ex.trim().length > 0, `${item.id} ex eksik`);
    assert.ok(item.ext && item.ext.trim().length > 0, `${item.id} ext eksik`);
    const exKey = item.ex.trim().toLowerCase();
    assert.ok(!seenEx.has(exKey), `Tekrarlayan C2 ana örnek cümle: ${item.id} -> ${item.ex}`);
    assert.ok(!otherEx.has(exKey), `Diğer desteyle çakışan C2 ana örnek cümle: ${item.id} -> ${item.ex}`);
    assert.ok(!seenAllC2.has(exKey), `C2 içinde genel tekrar eden cümle: ${item.id} -> ${item.ex}`);
    seenEx.add(exKey);
    seenAllC2.add(exKey);

    assert.ok(!/[()]/.test(item.ex), `${item.id} ex parantez meta-metni içermemeli: ${item.ex}`);
    assert.ok(!/\?/.test(item.ex), `${item.id} ana örnek cümle soru olmamalı: ${item.ex}`);
    assert.ok(terminalPunct.test(item.ex.trim()), `${item.id} ex bitiş noktalaması eksik: ${item.ex}`);
    assert.ok(terminalPunct.test(item.ext.trim()), `${item.id} ext bitiş noktalaması eksik: ${item.ext}`);
    assert.equal(
      item.ex.trim().endsWith("?"),
      item.ext.trim().endsWith("?"),
      `${item.id} ana cümle EN/TR soru işareti uyuşmazlığı`
    );
    totalSentences += 1;
    if (splitHighlightedExample(item.ex, item.w)) highlighted += 1;

    assert.ok(Array.isArray(item.exs) && item.exs.length >= 2, `${item.id} en az 2 ek cümle içermeli`);
    assert.ok(
      item.exs.some((e) => e.k === "q" && e.en.includes("?") && e.tr.includes("?")),
      `${item.id} geçerli soru cümlesi içermeli`
    );

    let itemHasSense = false;
    for (const extra of item.exs) {
      assert.ok(extra.en.trim().length > 0 && extra.tr.trim().length > 0, `${item.id} boş ek cümle`);
      const extraKey = extra.en.trim().toLowerCase();
      assert.ok(!seenAllC2.has(extraKey), `C2 içinde tekrar eden ek cümle: ${item.id} -> ${extra.en}`);
      seenAllC2.add(extraKey);

      assert.ok(!/[()]/.test(extra.en), `${item.id} ek cümle parantez meta-metni içermemeli: ${extra.en}`);
      assert.ok(!/\?\s*—/.test(extra.en), `${item.id} iki konuşmacılı Q&A diyaloğu içermemeli: ${extra.en}`);
      assert.ok(!/\?.*\?/.test(extra.en), `${item.id} çift soru içermemeli: ${extra.en}`);
      assert.ok(terminalPunct.test(extra.en.trim()), `${item.id} ek en bitiş noktalaması eksik: ${extra.en}`);
      assert.ok(terminalPunct.test(extra.tr.trim()), `${item.id} ek tr bitiş noktalaması eksik: ${extra.tr}`);
      if (extra.k !== "q") {
        assert.ok(!/\?/.test(extra.en), `${item.id} (${extra.k}) soru işareti içermemeli: ${extra.en}`);
      }
      assert.equal(
        extra.en.trim().endsWith("?"),
        extra.tr.trim().endsWith("?"),
        `${item.id} EN/TR soru işareti uyuşmazlığı: ${extra.en} | ${extra.tr}`
      );
      if (extra.k === "warn") {
        warnCount += 1;
        assert.ok(extra.l && extra.l.trim().length > 0, `${item.id} warn etiketi eksik`);
        assert.ok(extra.n && extra.n.trim().length > 0, `${item.id} warn notu eksik`);
      }
      if (extra.k === "sense") {
        senseCount += 1;
        itemHasSense = true;
        assert.ok(extra.l && extra.l.trim().length > 0, `${item.id} sense etiketi eksik`);
      }
      totalSentences += 1;
      if (splitHighlightedExample(extra.en, item.w)) highlighted += 1;
    }

    if (item.p && item.p.includes("/")) {
      assert.ok(itemHasSense, `Çok türlü C2 kaydı (${item.id} ${item.w} — ${item.p}) en az 1 sense cümlesi içermeli`);
    }
  }

  assert.equal(highlighted, totalSentences, `Tüm C2 cümlelerinde hedef kelime vurgulanmalı (${highlighted}/${totalSentences})`);
  assert.ok(totalSentences >= 2850, `C2 toplam cümle sayısı >= 2850 bekleniyordu, gelen: ${totalSentences}`);
  assert.ok(warnCount >= 300, `Yeterli C2 dikkat cümlesi bekleniyordu, gelen: ${warnCount}`);
  assert.ok(senseCount >= 390, `Yeterli C2 farklı anlam cümlesi bekleniyordu, gelen: ${senseCount}`);

  // Kritik C2 gramer, telaffuz, eşdizim ve yazım tuzakları dikkat (warn) kartı içermeli
  for (const warnId of [
    "C2-0101",
    "C2-0170",
    "C2-0209",
    "C2-0225",
    "C2-0407",
    "C2-0524",
    "C2-0548",
    "C2-0566",
    "C2-0599",
    "C2-0634",
    "C2-0701",
    "C2-0725",
    "C2-0751",
    "C2-0764",
    "C2-0841",
    "C2-0851",
    "C2-0856",
  ]) {
    const it = c2Items.find((i) => i.id === warnId);
    assert.ok(it, `${warnId} bulunamadı`);
    assert.ok(
      it.exs?.some((e) => e.k === "warn" && e.n && e.n.trim().length > 0),
      `${warnId} (${it.w}) gramer/kullanım dikkat kartı içermeli`
    );
  }

  // En zengin çok anlamlı C2 vitrin kelimeleri 8+ cümle içermeli
  for (const showcaseId of ["C2-0245", "C2-0251", "C2-0367", "C2-0509", "C2-0581", "C2-0656", "C2-0749", "C2-0809"]) {
    const rich = c2Items.find((i) => i.id === showcaseId);
    assert.ok(rich, `${showcaseId} bulunamadı`);
    assert.ok(
      1 + (rich.exs?.length ?? 0) >= 8,
      `${showcaseId} (${rich.w}) en az 8 toplam cümle içermeli, mevcut: ${1 + (rich.exs?.length ?? 0)}`
    );
  }

  // Zenginleştirilmiş çok anlamlı C2 kelimeleri 6+ cümle içermeli
  for (const richId of [
    "C2-0013",
    "C2-0038",
    "C2-0095",
    "C2-0096",
    "C2-0102",
    "C2-0109",
    "C2-0136",
    "C2-0171",
    "C2-0195",
    "C2-0199",
    "C2-0225",
    "C2-0249",
    "C2-0359",
    "C2-0372",
    "C2-0413",
    "C2-0500",
    "C2-0577",
    "C2-0620",
    "C2-0628",
    "C2-0636",
    "C2-0651",
    "C2-0661",
    "C2-0668",
    "C2-0673",
    "C2-0834",
    "C2-0861",
  ]) {
    const rich = c2Items.find((i) => i.id === richId);
    assert.ok(rich, `${richId} bulunamadı`);
    assert.ok(
      1 + (rich.exs?.length ?? 0) >= 6,
      `${richId} (${rich.w}) en az 6 toplam cümle içermeli, mevcut: ${1 + (rich.exs?.length ?? 0)}`
    );
  }

  // C2 ek cümleleri (exs) arama dizinine dahil olmalı
  const c2SenseSearch = filterLexicon(fullBundle, {}, {
    deck: "C2",
    status: "ALL",
    query: "tatlı su levreği",
  });
  assert.ok(c2SenseSearch.some((i) => i.w === "perch"), "C2 exs içindeki Türkçe anlam aramada bulunmalı");

  const c2IdiomSearch = filterLexicon(fullBundle, {}, {
    deck: "C2",
    status: "ALL",
    query: "tekinsiz vadi",
  });
  assert.ok(c2IdiomSearch.some((i) => i.w === "uncanny"), "C2 zenginleştirilmiş not/cümle aramada bulunmalı");

  const c2UpgradeSearch = filterLexicon(fullBundle, {}, {
    deck: "C2",
    status: "ALL",
    query: "yankı odası",
  });
  assert.ok(c2UpgradeSearch.some((i) => i.w === "echo"), "C2 ikinci tur zenginleştirilmiş deyim aramada bulunmalı");
});

test("phrase-drill & upgraded highlight: diyalog ayrıştırma, DNA etiketi, boşluk doldurma alıştırması ve kalıp vurguları", () => {
  assert.equal(isPhraseTrack("PV"), true);
  assert.equal(isPhraseTrack("GK"), true);
  assert.equal(isPhraseTrack("ED"), true);
  assert.equal(isPhraseTrack("B2"), false);

  assert.equal(getShortSectionLabel("1. GET Ailesi (En Kritik 15)"), "GET Ailesi");
  assert.equal(
    getShortSectionLabel("Sabit Edat Tuzakları (Fiil / Sıfat + Edat)"),
    "Sabit Edat Tuzakları"
  );

  // Mini diyalog ayrıştırma
  const turns = parseDialogueTurns(
    "A: Are you coming tonight? / B: Count me in!",
    "A: Bu akşam geliyor musun? / B: Beni de yaz!"
  );
  assert.ok(turns);
  assert.equal(turns.length, 2);
  assert.equal(turns[0].speaker, "A");
  assert.equal(turns[0].en, "Are you coming tonight?");
  assert.equal(turns[1].speaker, "B");
  assert.equal(turns[1].tr, "Beni de yaz!");
  assert.equal(parseDialogueTurns("Plain sentence without turns", "Düz cümle"), null);

  // Genişletilmiş phrase vurgulama (ayrılabilir 6 sözcük, 'it' yuvası, kısaltmalı be used to, virgüllü sıfat, vs çiftleri)
  assert.equal(
    splitHighlightedExample("Don't take your bad mood out on the waiter.", "take it out on")?.match,
    "take your bad mood out on"
  );
  assert.equal(
    splitHighlightedExample("You'd better leave before the storm hits.", "had better")?.match,
    "'d better"
  );
  assert.equal(
    splitHighlightedExample("I'm not used to eating dinner at ten o'clock.", "be used to + -ing")?.match,
    "'m not used to"
  );
  assert.equal(
    splitHighlightedExample("The bride's sister made a brief, hilarious speech.", "make a speech")?.match,
    "made a brief, hilarious speech"
  );
  assert.equal(
    splitHighlightedExample("Although it rained, we hiked anyway.", "although vs despite")?.match,
    "Although"
  );
  assert.equal(
    splitHighlightedExample("Did that explain it clearly enough?", "That explains it")?.match,
    "that explain it"
  );

  // Gerçek sözlük üzerinde DNA + Cloze Quiz deterministik doğrulaması
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  const pvItems = fullBundle.items.filter((i) => i.t === "PV");
  const gkItems = fullBundle.items.filter((i) => i.t === "GK");
  const edItems = fullBundle.items.filter((i) => i.t === "ED");

  const pvSample = pvItems.find((i) => i.id === "PV-001");
  const gkSample = gkItems.find((i) => i.id === "GK-001");
  const edSample = edItems.find((i) => i.id === "ED-001");
  assert.ok(pvSample && gkSample && edSample);

  const pvDna = getPhraseDna(pvSample, pvItems);
  assert.ok(pvDna);
  assert.equal(pvDna.track, "PV");
  assert.ok(pvDna.metaParts.length >= 2);
  assert.ok(pvDna.siblings.length >= 1);

  const gkDna = getPhraseDna(gkSample, gkItems);
  assert.ok(gkDna && gkDna.metaParts.length >= 2);

  const edDna = getPhraseDna(edSample, edItems);
  assert.ok(edDna && edDna.metaParts.length >= 1 && edDna.siblings.length >= 1);

  const deckPairs: Array<[typeof pvSample, typeof pvItems]> = [
    [pvSample, pvItems],
    [gkSample, gkItems],
    [edSample, edItems],
  ];

  for (const [sample, deck] of deckPairs) {
    const drills1 = buildClozeDrills(sample, deck);
    const drills2 = buildClozeDrills(sample, deck);
    assert.ok(drills1.length >= 2, `${sample.id} en az 2 alıştırma cümlesi üretmeli`);
    assert.deepEqual(drills1, drills2, `${sample.id} alıştırma üretimi deterministik olmalı`);
    for (const d of drills1) {
      assert.equal(d.options.length, 4, `${sample.id} 4 seçenek üretmeli`);
      const correctCount = d.options.filter((o) => o === d.answer).length;
      assert.equal(correctCount, 1, `${sample.id} tam 1 doğru seçenek içermeli`);
      assert.ok(d.answer.trim().length > 0, `${sample.id} boş cevap üretmemeli`);
    }
  }
});

test("PV, GK ve ED multi-examples: 711 deyim/kalıp/eşdizim kaydının tamamı zengin cümle, diyalog, uyarı ve %100 vurgu içerir", () => {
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
  const pvItems = fullBundle.items.filter((i) => i.t === "PV");
  const gkItems = fullBundle.items.filter((i) => i.t === "GK");
  const edItems = fullBundle.items.filter((i) => i.t === "ED");
  assert.equal(pvItems.length, 240);
  assert.equal(gkItems.length, 115);
  assert.equal(edItems.length, 356);

  const otherSentences = new Set<string>();
  for (const it of fullBundle.items) {
    if (!isPhraseTrack(it.t)) {
      if (it.ex) otherSentences.add(it.ex.trim().toLowerCase());
      if (it.exs) {
        for (const e of it.exs) otherSentences.add(e.en.trim().toLowerCase());
      }
    }
  }

  const phraseItems = [...pvItems, ...gkItems, ...edItems];
  const seenPhrase = new Set<string>();
  let totalSentences = 0;
  let highlighted = 0;
  let dialCount = 0;
  let warnBadGoodCount = 0;

  for (const item of phraseItems) {
    assert.ok(item.ex && item.ext, `${item.id} ana örnek eksik`);
    const pKey = item.ex.trim().toLowerCase();
    assert.ok(!seenPhrase.has(pKey), `${item.id} tekrarlayan ana cümle: ${item.ex}`);
    assert.ok(!otherSentences.has(pKey), `${item.id} CEFR ile çakışan ana cümle: ${item.ex}`);
    seenPhrase.add(pKey);
    totalSentences += 1;
    if (splitHighlightedExample(item.ex, item.w)) highlighted += 1;

    assert.ok(
      Array.isArray(item.exs) && item.exs.length >= 4,
      `${item.id} (${item.w}) en az 4 ek cümle (>=5 toplam) içermeli, mevcut: ${item.exs?.length ?? 0}`
    );

    let hasDial = false;
    let hasQ = false;
    let hasWarn = false;

    for (const extra of item.exs) {
      assert.ok(extra.en.trim().length > 0 && extra.tr.trim().length > 0, `${item.id} boş ek cümle`);
      assert.ok(!/[()]/.test(extra.en), `${item.id} en parantez içermemeli: ${extra.en}`);
      const key = extra.en.trim().toLowerCase();
      assert.ok(!seenPhrase.has(key), `${item.id} tekrarlayan ek cümle: ${extra.en}`);
      assert.ok(!otherSentences.has(key), `${item.id} CEFR ile çakışan ek cümle: ${extra.en}`);
      seenPhrase.add(key);

      if (extra.k === "dial") {
        hasDial = true;
        dialCount += 1;
        assert.ok(parseDialogueTurns(extra.en, extra.tr), `${item.id} diyalog A/B ayrışamadı`);
      }
      if (extra.k === "q") {
        hasQ = true;
        assert.ok(extra.en.trim().endsWith("?") && extra.tr.trim().endsWith("?"), `${item.id} soru ? ile bitmeli`);
      }
      if (extra.k === "warn") {
        hasWarn = true;
        assert.ok(extra.l && extra.n, `${item.id} warn başlık/not eksik`);
        if (extra.bad && extra.good) warnBadGoodCount += 1;
      }

      totalSentences += 1;
      if (splitHighlightedExample(extra.en, item.w)) highlighted += 1;
    }

    assert.ok(hasDial, `${item.id} mini diyalog içermeli`);
    assert.ok(hasQ, `${item.id} soru cümlesi içermeli`);
    assert.ok(hasWarn, `${item.id} dikkat/tuzak kartı içermeli`);
  }

  assert.equal(
    highlighted,
    totalSentences,
    `Tüm PV/GK/ED cümlelerinde hedef ifade vurgulanmalı (${highlighted}/${totalSentences})`
  );
  assert.ok(totalSentences >= 4300, `Toplam PV/GK/ED cümle >= 4300 bekleniyordu, gelen: ${totalSentences}`);
  assert.ok(dialCount >= 711, `Her kayıtta en az 1 diyalog bekleniyordu, gelen: ${dialCount}`);
  assert.ok(warnBadGoodCount >= 711, `Her kayıtta Yanlış/Doğru kıyaslı uyarı bekleniyordu, gelen: ${warnBadGoodCount}`);

  // Diyalog, uyarı ve bad/good alanları aramada bulunabilmeli
  const trapSearch = filterLexicon(fullBundle, {}, {
    deck: "ED",
    status: "ALL",
    query: "married with",
  });
  assert.ok(trapSearch.some((i) => i.id === "ED-268"), "ED-268 bad/good tuzağı aramada bulunmalı");
});

test("word-lookup: cümle içi kelime tıklama sözlüğü, kök bulucu, kısaltma ve token ayrıştırıcı", () => {
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  // Doğrudan sözlük eşleşmesi
  const winter = lookupEnglishWord("winter", fullBundle);
  assert.equal(winter.found, true);
  assert.equal(winter.isInflected, false);
  assert.ok(winter.tr.toLowerCase().includes("kış"));

  // Çekimli fiil / düzensiz çoğul / iyelik / zarf kök bulucu
  const went = lookupEnglishWord("went", fullBundle);
  assert.equal(went.found, true);
  assert.equal(went.lemma.toLowerCase(), "go");
  assert.equal(went.isInflected, true);

  const children = lookupEnglishWord("children", fullBundle);
  assert.equal(children.found, true);
  assert.equal(children.lemma.toLowerCase(), "child");
  assert.equal(children.isInflected, true);

  const finished = lookupEnglishWord("finished", fullBundle);
  assert.equal(finished.found, true);
  assert.equal(finished.lemma.toLowerCase(), "finish");
  assert.ok(finished.pos?.includes("fiil"), "Çekimli -ed fiili isim yerine fiil anlamını seçmeli");
  assert.ok(finished.tr.toLowerCase().includes("bitir"), `'finished' için fiil anlamı bekleniyordu, gelen: ${finished.tr}`);

  const possessive = lookupEnglishWord("sister's", fullBundle);
  assert.equal(possessive.found, true);
  assert.equal(possessive.lemma.toLowerCase(), "sister");

  // Kısaltma ve işlev sözcükleri
  const dont = lookupEnglishWord("don't", fullBundle);
  assert.equal(dont.found, true);
  assert.ok(dont.tr.length > 0);

  const snooze = lookupEnglishWord("snooze", fullBundle);
  assert.equal(snooze.found, true);
  assert.ok(snooze.tr.includes("alarm"));

  // Tireli bileşik kelime
  const compound = lookupEnglishWord("full-time", fullBundle);
  assert.equal(compound.found, true);

  // Bilinmeyen anlamsız kelime zarifçe found: false döner
  const unknown = lookupEnglishWord("zxqvbnm", fullBundle);
  assert.equal(unknown.found, false);

  // Token ayrıştırıcı noktalama, apostrof, aksanlı Latin harfleri ve a.m./p.m. korur
  const sample = "I don't think my sister's well-known café opens at 7:15 a.m.!";
  const tokens = tokenizeTextChunk(sample, false);
  assert.equal(tokens.map((t) => t.text).join(""), sample);
  const words = tokens.filter((t) => t.isWord).map((t) => t.text);
  assert.deepEqual(words, [
    "I",
    "don't",
    "think",
    "my",
    "sister's",
    "well-known",
    "café",
    "opens",
    "at",
    "a.m.",
  ]);

  // --- BAĞLAMSAL ANLAM AYRIMI (trying, working, shift, saw, left, standing, moving, leaves, building) ---
  const pvGetUsedTo = fullBundle.items.find((i) => i.w.toLowerCase() === "get used to");
  assert.ok(pvGetUsedTo, "PV destesinde 'get used to' bulunmalı");
  const nightShiftSentence =
    "I'm still trying to get used to working the night shift.";

  const tryingVerb = lookupEnglishWord("trying", fullBundle, {
    sentence: nightShiftSentence,
    wordIndex: 2,
    isHighlighted: false,
    contextItem: pvGetUsedTo,
  });
  assert.equal(tryingVerb.found, true);
  assert.equal(tryingVerb.lemma.toLowerCase(), "try");
  assert.ok(
    tryingVerb.tr.toLowerCase().includes("denemek"),
    `trying fiil bağlamında 'denemek' dönmeli, gelen: ${tryingVerb.tr}`
  );
  assert.ok(
    tryingVerb.alternatives.some((a) => a.tr.toLowerCase().includes("zorlayıcı")),
    "trying alternatiflerinde C1 sıfat anlamı (zorlayıcı) yer almalı"
  );

  const tryingAdj = lookupEnglishWord("trying", fullBundle, {
    sentence: "It was a very trying week for the team.",
    wordIndex: 4,
  });
  assert.equal(tryingAdj.found, true);
  assert.ok(
    tryingAdj.tr.toLowerCase().includes("zorlayıcı"),
    `trying sıfat bağlamında 'zorlayıcı' dönmeli, gelen: ${tryingAdj.tr}`
  );
  assert.ok(
    tryingAdj.alternatives.some((a) => a.tr.toLowerCase().includes("denemek")),
    "trying sıfat bağlamında alternatiflerde 'denemek' yer almalı"
  );

  const workingVerb = lookupEnglishWord("working", fullBundle, {
    sentence: nightShiftSentence,
    wordIndex: 7,
  });
  assert.equal(workingVerb.lemma.toLowerCase(), "work");
  assert.ok(workingVerb.tr.toLowerCase().includes("çalışmak"));

  const shiftNoun = lookupEnglishWord("shift", fullBundle, {
    sentence: nightShiftSentence,
    wordIndex: 10,
  });
  assert.ok(
    shiftNoun.tr.toLowerCase().includes("vardiya"),
    `night shift bağlamında 'vardiya' dönmeli, gelen: ${shiftNoun.tr}`
  );
  assert.ok(shiftNoun.alternatives.some((a) => (a.pos ?? "").includes("fiil")));

  const usedInPhrase = lookupEnglishWord("used", fullBundle, {
    sentence: nightShiftSentence,
    wordIndex: 5,
    isHighlighted: true,
    contextItem: pvGetUsedTo,
  });
  assert.equal(usedInPhrase.phraseContext?.phrase, pvGetUsedTo.w);

  const sawVerb = lookupEnglishWord("saw", fullBundle, {
    sentence: "I saw him at the station yesterday.",
    wordIndex: 1,
  });
  assert.equal(sawVerb.lemma.toLowerCase(), "see");
  assert.ok(sawVerb.tr.toLowerCase().includes("görmek"));

  const sawNoun = lookupEnglishWord("saw", fullBundle, {
    sentence: "He used a sharp saw to cut the timber.",
    wordIndex: 4,
  });
  assert.equal(sawNoun.lemma.toLowerCase(), "saw");
  assert.ok(sawNoun.tr.toLowerCase().includes("testere"));

  const leftVerb = lookupEnglishWord("left", fullBundle, {
    sentence: "They left early before the rain started.",
    wordIndex: 1,
  });
  assert.equal(leftVerb.lemma.toLowerCase(), "leave");

  const leftDir = lookupEnglishWord("left", fullBundle, {
    sentence: "Turn left at the next traffic light.",
    wordIndex: 1,
  });
  assert.ok(leftDir.tr.toLowerCase().includes("sol"));

  const standingVerb = lookupEnglishWord("standing", fullBundle, {
    sentence: "She is standing by the front door.",
    wordIndex: 2,
  });
  assert.equal(standingVerb.lemma.toLowerCase(), "stand");
  assert.ok(standingVerb.tr.toLowerCase().includes("ayakta durmak"));

  const movingVerb = lookupEnglishWord("moving", fullBundle, {
    sentence: "We are moving to Izmir next month.",
    wordIndex: 2,
  });
  assert.equal(movingVerb.lemma.toLowerCase(), "move");

  const leavesVerb = lookupEnglishWord("leaves", fullBundle, {
    sentence: "The train leaves at 7:15 a.m.",
    wordIndex: 2,
  });
  assert.equal(leavesVerb.lemma.toLowerCase(), "leave");

  const leavesNoun = lookupEnglishWord("leaves", fullBundle, {
    sentence: "Dry leaves covered the footpath.",
    wordIndex: 1,
  });
  assert.equal(leavesNoun.lemma.toLowerCase(), "leaf");

  // --- CVC + SESSİZ -E YAZIM KORUMASI (using != us, cared != car, coping != cop vb.) ---
  const cvcExpected: Array<[string, string]> = [
    ["using", "use"],
    ["cared", "care"],
    ["staring", "stare"],
    ["stared", "stare"],
    ["hoping", "hope"],
    ["hoped", "hope"],
    ["coping", "cope"],
    ["scaring", "scare"],
    ["hating", "hate"],
    ["hated", "hate"],
    ["noting", "note"],
    ["noted", "note"],
    ["taping", "tape"],
    ["taped", "tape"],
    ["dining", "dine"],
    ["biting", "bite"],
    ["rated", "rate"],
    ["baring", "bare"],
    ["bared", "bare"],
    ["scraping", "scrape"],
  ];
  for (const [surface, expectedLemma] of cvcExpected) {
    const res = lookupEnglishWord(surface, fullBundle);
    assert.equal(
      res.lemma.toLowerCase(),
      expectedLemma,
      `${surface} için kök '${expectedLemma}' bekleniyordu, gelen: '${res.lemma}' (${res.tr})`
    );
  }

  // Aksanlı kelimeler ve tamamlayıcı sözlük
  for (const w of ["café", "résumé", "naïve", "cliché", "façade", "a.m.", "p.m.", "commuters", "courtyard", "rooftop", "english", "turkish"]) {
    const res = lookupEnglishWord(w, fullBundle);
    assert.equal(res.found, true, `'${w}' sözlükte çözümlenmeli`);
  }

  // Tüm 32.000+ cümlede kapsam oranı %97.5 üzerinde olmalı
  let totalTokens = 0;
  let foundTokens = 0;
  for (const it of fullBundle.items) {
    const texts = [it.ex, ...(it.exs?.map((e) => e.en) ?? [])].filter(Boolean) as string[];
    for (const sentence of texts) {
      const sentenceWords = tokenizeTextChunk(sentence, false).filter((t) => t.isWord);
      for (let i = 0; i < sentenceWords.length; i += 1) {
        const w = sentenceWords[i].text;
        if (w.length === 1 && w !== "I" && w !== "a" && w !== "A") continue;
        totalTokens += 1;
        if (lookupEnglishWord(w, fullBundle, { sentence, wordIndex: i }).found) {
          foundTokens += 1;
        }
      }
    }
  }
  const coverageRatio = foundTokens / totalTokens;
  assert.ok(
    coverageRatio >= 0.975,
    `Tüm cümlelerde kelime kapsamı >= %97.5 olmalı, ölçülen: ${(coverageRatio * 100).toFixed(2)}%`
  );
});

test("sentence-slides & exampleLayout: yatay cümle slaytları, kenar dokunma ve ayar varsayılanları", () => {
  assert.equal(DEFAULT_ENGLISH_SETTINGS.exampleLayout, "carousel");
  assert.equal(normalizeSettings({}).exampleLayout, "carousel");
  assert.equal(normalizeSettings({ exampleLayout: "list" }).exampleLayout, "list");
  assert.equal(
    normalizeSettings({ exampleLayout: "invalid" as unknown as "list" }).exampleLayout,
    "carousel"
  );

  const exported = exportProgressJson(
    {},
    { ...DEFAULT_ENGLISH_SETTINGS, exampleLayout: "list" },
    createDefaultDeckCursors()
  );
  const parsed = parseProgressJson(exported);
  assert.equal(parsed.settings?.exampleLayout, "list");

  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  const pvGetOn = fullBundle.items.find((i) => i.w === "get on" && i.t === "PV");
  assert.ok(pvGetOn, "PV 'get on' bulunamadı");
  const slides = buildSentenceSlides(pvGetOn);
  assert.equal(slides.length, 1 + (pvGetOn.exs?.length ?? 0));
  assert.equal(slides[0].isPrimary, true);
  assert.equal(slides[0].en, pvGetOn.ex);
  assert.equal(slides[0].speakText, pvGetOn.ex);

  const dialSlide = slides.find((s) => s.kind === "dial");
  assert.ok(dialSlide && dialSlide.dialogueTurns && dialSlide.dialogueTurns.length === 2);
  assert.ok(!dialSlide.speakText.includes("A:"), "Diyalog seslendirme metni A:/B: konuşmacı etiketlerini temizlemeli");

  const warnSlide = slides.find((s) => s.kind === "warn");
  assert.ok(warnSlide && warnSlide.bad && warnSlide.good && warnSlide.note);

  // Sınır kırpma matematiği
  assert.equal(clampSlideIndex(-3, 7), 0);
  assert.equal(clampSlideIndex(99, 7), 6);
  assert.equal(clampSlideIndex(2, 7), 2);
  assert.equal(clampSlideIndex(0, 0), 0);
});

test("phrase-chunks (Stage 1): çok kelimeli ifade ortak seçimi, parça kırılımı, ayrılabilir PV ve koruma kuralları", () => {
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  // 1. Kullanıcının bildirdiği kesin örnek: PV-021 ("I'm burned out, I really need to get away for a few days.")
  const pvGetAway = fullBundle.items.find((it) => it.id === "PV-021");
  assert.ok(pvGetAway && pvGetAway.ex, "PV-021 bulunamadı");
  const analyzed021 = analyzeSentenceChunks(pvGetAway.ex, fullBundle, {
    targetWord: pvGetAway.w,
    contextItem: pvGetAway,
  });

  const words021 = analyzed021.tokens.filter((t) => t.isWord);
  const findWord = (w: string) =>
    words021.find((t) => t.text.toLowerCase() === w.toLowerCase());

  const burnedTok = findWord("burned");
  const outTok = findWord("out");
  const getTok = findWord("get");
  const awayTok = findWord("away");
  const aTok = findWord("a");
  const fewTok = findWord("few");
  const reallyTok = findWord("really");
  const daysTok = findWord("days");

  assert.ok(burnedTok?.chunkId && burnedTok.chunkId === outTok?.chunkId, "burned ve out aynı kalıpta birleşmeli");
  assert.ok(getTok?.chunkId && getTok.chunkId === awayTok?.chunkId, "get ve away aynı kalıpta birleşmeli");
  assert.ok(aTok?.chunkId && aTok.chunkId === fewTok?.chunkId, "a ve few aynı kalıpta birleşmeli");
  assert.equal(reallyTok?.chunkId, undefined, "really tekil kelime olarak kalmalı");
  assert.equal(daysTok?.chunkId, undefined, "days tekil kelime olarak kalmalı");

  const burnedOutChunk = analyzed021.chunks.get(burnedTok!.chunkId!)!;
  const burnedOutLookup = lookupPhraseChunk(burnedOutChunk, fullBundle, pvGetAway.ex);
  assert.equal(burnedOutLookup.isPhrase, true);
  assert.equal(burnedOutLookup.surface, "burned out");
  assert.equal(burnedOutLookup.lemma, "burn out");
  assert.equal(burnedOutLookup.track, "PV");
  assert.ok(
    burnedOutLookup.tr.toLowerCase().includes("tükenmiş"),
    `burned out anlamı 'tükenmiş' içermeli, gelen: ${burnedOutLookup.tr}`
  );
  assert.equal(burnedOutLookup.components?.length, 2);
  assert.equal(burnedOutLookup.components![0].surface, "burned");
  assert.equal(burnedOutLookup.components![0].lemma, "burn");
  assert.ok(burnedOutLookup.components![0].tr.toLowerCase().includes("yanmak"));
  assert.equal(burnedOutLookup.components![1].surface, "out");
  assert.ok(burnedOutLookup.components![1].roleNote?.includes("edat sezgisi"));

  const aFewChunk = analyzed021.chunks.get(aTok!.chunkId!)!;
  const aFewLookup = lookupPhraseChunk(aFewChunk, fullBundle, pvGetAway.ex);
  assert.equal(aFewLookup.lemma, "a few");
  assert.ok(aFewLookup.tr.toLowerCase().includes("birkaç"));
  assert.equal(aFewLookup.components?.length, 2);

  // 2. Ayrılabilir phrasal verb: "He took the whole engine apart yesterday."
  const sepSentence = "He took the whole engine apart yesterday.";
  const sepAnalyzed = analyzeSentenceChunks(sepSentence, fullBundle);
  const sepWords = sepAnalyzed.tokens.filter((t) => t.isWord);
  const tookTok = sepWords.find((w) => w.text === "took");
  const engineTok = sepWords.find((w) => w.text === "engine");
  const apartTok = sepWords.find((w) => w.text === "apart");
  assert.ok(tookTok?.chunkId && tookTok.chunkId === apartTok?.chunkId, "took ve apart birlikte seçilmeli");
  assert.equal(engineTok?.chunkId, undefined, "aradaki 'engine' kelimesi tekil kalmalı");
  const takeApartChunk = sepAnalyzed.chunks.get(tookTok!.chunkId!)!;
  assert.equal(takeApartChunk.canonical, "take apart");
  assert.equal(takeApartChunk.isSeparable, true);
  assert.equal(takeApartChunk.speakText, "take apart");

  // 3. Ayrılabilir PV yanlış pozitif korumaları ("turned warm in May" / "their broken flat tire in the rain")
  const fp1 = analyzeSentenceChunks(
    "Sales really picked up once the weather turned warm in May.",
    fullBundle
  );
  const fp1Words = fp1.tokens.filter((t) => t.isWord);
  assert.equal(fp1Words.find((w) => w.text === "turned")?.chunkId, undefined);
  assert.ok(
    fp1Words.find((w) => w.text === "picked")?.chunkId ===
      fp1Words.find((w) => w.text === "up")?.chunkId
  );

  const fp2 = analyzeSentenceChunks(
    "He calmly fixed their broken flat tire in the rain.",
    fullBundle
  );
  const fp2Words = fp2.tokens.filter((t) => t.isWord);
  assert.equal(fp2Words.find((w) => w.text === "broken")?.chunkId, undefined);

  // 4. "going to" koruması: yer yönelmesi vs gelecek zaman
  const goSchool = analyzeSentenceChunks("I'm going to school tomorrow.", fullBundle);
  const goSchoolCanonicals = [...goSchool.chunks.values()].map((c) => c.canonical);
  assert.ok(
    !goSchoolCanonicals.includes("going to"),
    "'going to school' gelecek zaman kalıbı olarak yanlış eşleşmemeli"
  );
  assert.ok(
    goSchoolCanonicals.includes("go to school"),
    "'going to school' doğal eşdizim ('go to school') olarak eşleşmeli"
  );

  const goPlace = analyzeSentenceChunks("I'm going to London tomorrow.", fullBundle);
  assert.equal(
    goPlace.tokens.find((t) => t.text === "going")?.chunkId,
    undefined,
    "'going to London' gelecek zaman kalıbı olarak yanlış eşleşmemeli"
  );

  const goFuture = analyzeSentenceChunks("I'm going to burn out soon.", fullBundle);
  const goFutureChunks = [...goFuture.chunks.values()].map((c) => c.canonical);
  assert.ok(goFutureChunks.includes("going to"));
  assert.ok(goFutureChunks.includes("burn out"));

  // 5. En uzun eşleşme önceliği: "ran out of" (3 kelime) > "ran out" (2 kelime)
  const longest = analyzeSentenceChunks(
    "She ran out of patience and gave up.",
    fullBundle
  );
  const longestCanonicals = [...longest.chunks.values()].map((c) => c.canonical);
  assert.ok(longestCanonicals.includes("run out of"));
  assert.ok(longestCanonicals.includes("give up"));

  // 6. Aşama 1 (PV + GK + ED — 4.370 cümle) tam derlem doğrulaması
  const stage1Items = fullBundle.items.filter(
    (it) => it.t === "PV" || it.t === "GK" || it.t === "ED"
  );
  let stage1Sentences = 0;
  let extraMweCount = 0;
  for (const it of stage1Items) {
    const texts = [it.ex, ...(it.exs?.map((e) => e.en) ?? [])].filter(
      Boolean
    ) as string[];
    for (const s of texts) {
      stage1Sentences += 1;
      const a = analyzeSentenceChunks(s, fullBundle, {
        targetWord: it.w,
        contextItem: it,
      });
      for (const ch of a.chunks.values()) {
        if (!ch.isCardTarget) extraMweCount += 1;
        const res = lookupPhraseChunk(ch, fullBundle, s);
        assert.equal(res.found, true);
        assert.equal(res.components?.length, ch.wordIndices.length);
      }
    }
  }
  assert.ok(stage1Sentences >= 4300, `Aşama 1 cümle sayısı >= 4300 olmalı, ölçülen: ${stage1Sentences}`);
  assert.ok(extraMweCount >= 1400, `Aşama 1 hedef-dışı kalıp tespiti >= 1400 olmalı, ölçülen: ${extraMweCount}`);
});

test("phrase-chunks (Stage 2): A1-A2 kalıpları, bağlamsal yanlış-pozitif korumaları ve 7.790 cümle tam taraması", () => {
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  const getCanonicals = (sentence: string) =>
    [...analyzeSentenceChunks(sentence, fullBundle).chunks.values()].map(
      (c) => c.canonical
    );

  // 1. Temel A1-A2 soru, günlük kalıp, eşdizim ve bileşik isimler
  assert.ok(getCanonicals("How many phone numbers did you write down?").includes("how many"));
  assert.ok(getCanonicals("How many phone numbers did you write down?").includes("phone number"));
  assert.ok(getCanonicals("How many phone numbers did you write down?").includes("write down"));
  assert.ok(getCanonicals("Excuse me, where is the train station?").includes("excuse me"));
  assert.ok(getCanonicals("Excuse me, where is the train station?").includes("train station"));
  assert.ok(getCanonicals("I drank orange juice before going for a walk.").includes("orange juice"));
  assert.ok(getCanonicals("I drank orange juice before going for a walk.").includes("go for a walk"));
  assert.ok(getCanonicals("She fell asleep quickly in the living room.").includes("fall asleep"));
  assert.ok(getCanonicals("She fell asleep quickly in the living room.").includes("living room"));
  assert.ok(getCanonicals("Please stay in touch after you go on holiday.").includes("stay in touch"));
  assert.ok(getCanonicals("Please stay in touch after you go on holiday.").includes("go on holiday"));
  assert.ok(getCanonicals("The joke made everyone laugh out loud.").includes("laugh out loud"));
  assert.ok(!getCanonicals("The joke made everyone laugh out loud.").includes("make out"));

  // 2. Geçişsiz edat koruması ("stay in", "walk in", "drop in")
  assert.ok(
    getCanonicals("A rainy Sunday is the best excuse to stay in and read.").includes("stay in")
  );
  assert.ok(!getCanonicals("We stayed in a small hotel near the coast.").includes("stay in"));
  assert.ok(!getCanonicals("How long will you stay in Izmir?").includes("stay in"));
  assert.ok(!getCanonicals("Enjoy your stay in Cappadocia!").includes("stay in"));
  assert.ok(
    !getCanonicals("How can cities grow while staying in harmony with nature?").includes("stay in")
  );
  assert.ok(!getCanonicals("I love walking in nature every weekend.").includes("walk in"));
  assert.ok(getCanonicals("She walked in quietly and smiled.").includes("walk in"));
  assert.ok(!getCanonicals("The prices of fresh fruit dropped in summer.").includes("drop in"));
  assert.ok(
    !getCanonicals("What caused the sudden drop in temperature this evening?").includes("drop in")
  );
  assert.ok(getCanonicals("Feel free to drop in anytime.").includes("drop in"));

  // 3. Ayrılabilir PV ve literal hareket / soru korumaları
  const makeUpAnalyzed = analyzeSentenceChunks(
    "Is that story really true, or did you make it up?",
    fullBundle
  );
  const makeUpCanonicals = [...makeUpAnalyzed.chunks.values()].map((c) => c.canonical);
  assert.ok(makeUpCanonicals.includes("make up"), "did you make it up? -> make ... up eşleşmeli");
  assert.ok(!makeUpCanonicals.includes("do up"), "did ... up yanlış pozitif oluşmamalı");

  assert.ok(
    !getCanonicals("I put my alarm clock across the room so I have to get up.").includes(
      "put across"
    )
  );
  assert.ok(
    !getCanonicals("She ran quickly up the stairs to answer the phone.").includes("run up")
  );
  assert.ok(
    !getCanonicals("He was breathing heavily after running up five flights of stairs.").includes(
      "run up"
    )
  );
  assert.ok(!getCanonicals("Where did you go for your summer holiday?").includes("go for"));
  assert.ok(!getCanonicals("How much sugar do you take in your tea?").includes("take in"));
  assert.ok(!getCanonicals("We went on a short school trip yesterday.").includes("go on"));
  assert.ok(getCanonicals("Let's go on a picnic while the weather is mild.").includes("go on a picnic"));

  // 4. Aşama 2 (A1 + A2 — 7.790 cümle) tam derlem doğrulaması
  const stage2Items = fullBundle.items.filter(
    (it) => it.t === "A1" || it.t === "A2"
  );
  let stage2Sentences = 0;
  let stage2ChunkCount = 0;
  let sentencesWithChunks = 0;
  for (const it of stage2Items) {
    const texts = [it.ex, ...(it.exs?.map((e) => e.en) ?? [])].filter(
      Boolean
    ) as string[];
    for (const s of texts) {
      stage2Sentences += 1;
      const a = analyzeSentenceChunks(s, fullBundle, {
        targetWord: it.w,
        contextItem: it,
      });
      if (a.chunks.size > 0) sentencesWithChunks += 1;
      for (const ch of a.chunks.values()) {
        stage2ChunkCount += 1;
        const res = lookupPhraseChunk(ch, fullBundle, s);
        assert.equal(res.found, true, `Çözümlenemeyen Aşama 2 kalıbı: ${ch.canonical} (${s})`);
        assert.equal(
          res.components?.length,
          ch.wordIndices.length,
          `Parça kırılımı eksik: ${ch.canonical} (${s})`
        );
      }
    }
  }
  assert.ok(
    stage2Sentences >= 7700,
    `Aşama 2 cümle sayısı >= 7700 olmalı, ölçülen: ${stage2Sentences}`
  );
  assert.ok(
    stage2ChunkCount >= 3000,
    `Aşama 2 toplam kalıp tespiti >= 3000 olmalı, ölçülen: ${stage2ChunkCount}`
  );
  assert.ok(
    sentencesWithChunks / stage2Sentences >= 0.33,
    `Aşama 2 cümle kapsamı >= %33 olmalı, ölçülen: ${((sentencesWithChunks / stage2Sentences) * 100).toFixed(1)}%`
  );
});

test("phrase-chunks (Stage 3): B1-B2 kalıpları, ileri bağlam korumaları ve 14.704 cümle tam taraması", () => {
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  const getCanonicals = (sentence: string) =>
    [...analyzeSentenceChunks(sentence, fullBundle).chunks.values()].map(
      (c) => c.canonical
    );

  // 1. B1-B2 geçiş bağlaçları, fiil/sıfat+edat kalıpları, deyimler ve bileşik kavramlar
  assert.ok(getCanonicals("Have you ever visited coastal towns along the Black Sea?").includes("have you ever"));
  assert.ok(getCanonicals("Have you ever visited coastal towns along the Black Sea?").includes("coastal town"));
  assert.ok(getCanonicals("Have you ever visited coastal towns along the Black Sea?").includes("black sea"));
  assert.ok(getCanonicals("Solar panels play a vital role in renewable energy.").includes("solar panel"));
  assert.ok(getCanonicals("Solar panels play a vital role in renewable energy.").includes("play a vital role"));
  assert.ok(getCanonicals("Solar panels play a vital role in renewable energy.").includes("renewable energy"));
  assert.ok(getCanonicals("Thousands of residents rely on clean drinking water.").includes("thousands of"));
  assert.ok(getCanonicals("Thousands of residents rely on clean drinking water.").includes("drinking water"));
  assert.ok(getCanonicals("Missing that stressful job turned out to be a blessing in disguise.").includes("turn out"));
  assert.ok(getCanonicals("Missing that stressful job turned out to be a blessing in disguise.").includes("a blessing in disguise"));
  assert.ok(getCanonicals("From start to finish, she managed to stay ahead of schedule.").includes("from start to finish"));
  assert.ok(getCanonicals("From start to finish, she managed to stay ahead of schedule.").includes("manage to"));
  assert.ok(getCanonicals("From start to finish, she managed to stay ahead of schedule.").includes("ahead of"));
  assert.ok(getCanonicals("In comparison with last year, the bridge serves as a vital link.").includes("in comparison with"));
  assert.ok(getCanonicals("In comparison with last year, the bridge serves as a vital link.").includes("serve as"));

  // 2. B1-B2 taramasında yakalanan tüm yanlış-pozitif korumaları
  assert.ok(
    !getCanonicals(
      "The historian's newly translated letters brought a startling revelation about medieval trade networks."
    ).includes("bring about")
  );
  const sumUpCanon = getCanonicals(
    "How did the speaker sum up such a tangled legal debate so elegantly in two sentences?"
  );
  assert.ok(sumUpCanon.includes("sum up"));
  assert.ok(!sumUpCanon.includes("do up"));

  const straightenCanon = getCanonicals(
    "One brief phone call quickly straightened out the duplicate ferry booking."
  );
  assert.ok(straightenCanon.includes("phone call"));
  assert.ok(straightenCanon.includes("straighten out"));
  assert.ok(!straightenCanon.includes("call out"));

  const letOutCanon = getCanonicals(
    "What made you let out a quiet chuckle while reading your phone?"
  );
  assert.ok(letOutCanon.includes("let out"));
  assert.ok(!letOutCanon.includes("make out"));

  assert.ok(
    !getCanonicals(
      "The excited spaniel ran straight over to lick my fingers after spotting the dog biscuit."
    ).includes("run over")
  );
  assert.ok(
    !getCanonicals("After two winters in Erzurum, she is used to walking in freezing snow.").includes(
      "walk in"
    )
  );
  assert.ok(
    !getCanonicals("Through a break in the clouds, hikers caught a stunning glimpse of the glacier.").includes(
      "break in"
    )
  );
  assert.ok(
    !getCanonicals("Auditors cited severe neglect of routine bridge drainage checks in the inspection report.").includes(
      "check in"
    )
  );
  assert.ok(
    getCanonicals("Keep your booking confirmation number handy when checking in at the hotel.").includes(
      "check in"
    )
  );
  assert.ok(
    !getCanonicals("Which beloved childhood novel do you still keep on your bookshelf?").includes(
      "keep on"
    )
  );
  assert.ok(
    !getCanonicals("How many litres of water should a summer cyclist carry on an eighty-kilometre climb?").includes(
      "carry on"
    )
  );
  const sameDayCanon = getCanonicals("How do these two medications interact if taken on the same day?");
  assert.ok(!sameDayCanon.includes("take on"));
  assert.ok(sameDayCanon.includes("on the same day"));

  const onFootCanon = getCanonicals("How long does the shaded forest trail to the hidden waterfall take on foot?");
  assert.ok(!onFootCanon.includes("take on"));
  assert.ok(onFootCanon.includes("on foot"));

  assert.ok(
    !getCanonicals("Iron along the neat folds of the curtain before hanging it back up.").includes(
      "back up"
    )
  );
  assert.ok(
    !getCanonicals("Where did your brother and sister-in-law decide to go for their honeymoon?").includes(
      "go for"
    )
  );
  const dateBackCanon = getCanonicals(
    "The vast library archive holds maps dating back more than four hundred years."
  );
  assert.ok(dateBackCanon.includes("date back"));
  assert.ok(!dateBackCanon.includes("hold back"));

  assert.ok(
    !getCanonicals("Half a dozen wooden schooners lay quietly at anchor off the island.").includes(
      "lay off"
    )
  );
  assert.ok(
    !getCanonicals("Never pour cooled cooking grease down the sink, or it will clog the pipes.").includes(
      "cool down"
    )
  );
  const wayOutCanon = getCanonicals(
    "He refused to take the cowardly way out and stood by his design decision."
  );
  assert.ok(wayOutCanon.includes("way out"));
  assert.ok(!wayOutCanon.includes("take out"));

  // 3. Aşama 3 (B1 + B2 — 14.704 cümle) tam derlem doğrulaması
  const stage3Items = fullBundle.items.filter(
    (it) => it.t === "B1" || it.t === "B2"
  );
  let stage3Sentences = 0;
  let stage3ChunkCount = 0;
  let sentencesWithChunks = 0;
  for (const it of stage3Items) {
    const texts = [it.ex, ...(it.exs?.map((e) => e.en) ?? [])].filter(
      Boolean
    ) as string[];
    for (const s of texts) {
      stage3Sentences += 1;
      const a = analyzeSentenceChunks(s, fullBundle, {
        targetWord: it.w,
        contextItem: it,
      });
      if (a.chunks.size > 0) sentencesWithChunks += 1;
      for (const ch of a.chunks.values()) {
        stage3ChunkCount += 1;
        const res = lookupPhraseChunk(ch, fullBundle, s);
        assert.equal(res.found, true, `Çözümlenemeyen Aşama 3 kalıbı: ${ch.canonical} (${s})`);
        assert.equal(
          res.components?.length,
          ch.wordIndices.length,
          `Parça kırılımı eksik: ${ch.canonical} (${s})`
        );
      }
    }
  }
  assert.ok(
    stage3Sentences >= 14700,
    `Aşama 3 cümle sayısı >= 14700 olmalı, ölçülen: ${stage3Sentences}`
  );
  assert.ok(
    stage3ChunkCount >= 5000,
    `Aşama 3 toplam kalıp tespiti >= 5000 olmalı, ölçülen: ${stage3ChunkCount}`
  );
  assert.ok(
    sentencesWithChunks / stage3Sentences >= 0.295,
    `Aşama 3 cümle kapsamı >= %29.5 olmalı, ölçülen: ${((sentencesWithChunks / stage3Sentences) * 100).toFixed(1)}%`
  );
});

test("phrase-chunks (Stage 4 & Global QA): C1-C2 kalıpları ve tüm 32.768 cümlede eksiksiz kalite doğrulaması", () => {
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  const getCanonicals = (sentence: string) =>
    [...analyzeSentenceChunks(sentence, fullBundle).chunks.values()].map(
      (c) => c.canonical
    );

  // 1. C1-C2 ileri akademik bağlaçlar, deyimsel fiiller, sıfat+edat kalıpları ve bileşik kavramlar
  assert.ok(
    getCanonicals("The central bank acted swiftly to stave off a crisis on the brink of collapse.").includes("central bank")
  );
  assert.ok(
    getCanonicals("The central bank acted swiftly to stave off a crisis on the brink of collapse.").includes("stave off")
  );
  assert.ok(
    getCanonicals("The central bank acted swiftly to stave off a crisis on the brink of collapse.").includes("on the brink of")
  );
  assert.ok(
    getCanonicals("Marine biologists remain wary of policies detrimental to river deltas.").includes("marine biologist")
  );
  assert.ok(
    getCanonicals("Marine biologists remain wary of policies detrimental to river deltas.").includes("wary of")
  );
  assert.ok(
    getCanonicals("Marine biologists remain wary of policies detrimental to river deltas.").includes("detrimental to")
  );
  assert.ok(
    getCanonicals("Marine biologists remain wary of policies detrimental to river deltas.").includes("river delta")
  );
  assert.ok(
    getCanonicals("Despite the tight timetable, the complex bridge lift went off without a hitch.").includes("go off")
  );
  assert.ok(
    getCanonicals("Despite the tight timetable, the complex bridge lift went off without a hitch.").includes("without a hitch")
  );
  assert.ok(
    getCanonicals("An anonymous informant tipped investigators off about the mislabeled shipment.").includes("tip off")
  );
  assert.ok(
    getCanonicals("He propped himself up on two extra pillows after the standing ovation.").includes("prop up")
  );
  assert.ok(
    getCanonicals("He propped himself up on two extra pillows after the standing ovation.").includes("standing ovation")
  );

  // 2. C1-C2 yanlış-pozitif düzeltmeleri ("tune out" vs "make out", "tangled up" vs "got up")
  const tuneOutCanon = getCanonicals(
    "Constant breaking-news alerts can trigger news fatigue and make readers tune out altogether."
  );
  assert.ok(tuneOutCanon.includes("news fatigue"));
  assert.ok(tuneOutCanon.includes("tune out"));
  assert.ok(!tuneOutCanon.includes("make out"));

  const tangledSentence =
    "The small aid group got tangled up in months of customs red tape at the port.";
  const tangledAnalyzed = analyzeSentenceChunks(tangledSentence, fullBundle);
  const tangledCanon = [...tangledAnalyzed.chunks.values()].map((c) => c.canonical);
  assert.ok(tangledCanon.includes("tangle up"));
  assert.ok(tangledCanon.includes("red tape"));
  assert.ok(!tangledCanon.includes("get up"));
  const tangledChunk = [...tangledAnalyzed.chunks.values()].find(
    (c) => c.canonical === "tangle up"
  )!;
  const tangledLookup = lookupPhraseChunk(tangledChunk, fullBundle, tangledSentence);
  assert.ok(tangledLookup.tr.includes("dolanmış"));

  // 3. C1+C2 ve tüm 9 deste (32.768 cümle) tam derlem kalite kontrolü
  let totalSentences = 0;
  let totalChunks = 0;
  let c1c2Sentences = 0;
  let c1c2Chunks = 0;

  for (const it of fullBundle.items) {
    const texts = [it.ex, ...(it.exs?.map((e) => e.en) ?? [])].filter(
      Boolean
    ) as string[];
    const isC1C2 = it.t === "C1" || it.t === "C2";
    for (const s of texts) {
      totalSentences += 1;
      if (isC1C2) c1c2Sentences += 1;
      const a = analyzeSentenceChunks(s, fullBundle, {
        targetWord: it.w,
        contextItem: it,
      });
      for (const ch of a.chunks.values()) {
        totalChunks += 1;
        if (isC1C2) c1c2Chunks += 1;
        const res = lookupPhraseChunk(ch, fullBundle, s);
        assert.equal(res.found, true, `Çözümlenemeyen kalıp (${it.t}): ${ch.canonical} (${s})`);
        assert.ok(res.tr.trim().length >= 2, `Boş Türkçe anlam (${it.t}): ${ch.canonical}`);
        assert.equal(
          res.components?.length,
          ch.wordIndices.length,
          `Parça kırılımı eksik (${it.t}): ${ch.canonical} (${s})`
        );
        for (const comp of res.components ?? []) {
          assert.ok(
            comp.surface.trim().length > 0,
            `Boş parça yüzeyi (${it.t}): ${ch.canonical} (${s})`
          );
          assert.ok(
            comp.tr.trim().length >= 2 && !comp.tr.includes("tek başına yer almıyor"),
            `Eksik parça anlamı (${it.t}): '${comp.surface}' in ${ch.canonical} (${s})`
          );
        }
      }
    }
  }

  assert.ok(
    c1c2Sentences >= 5900,
    `C1+C2 cümle sayısı >= 5900 olmalı, ölçülen: ${c1c2Sentences}`
  );
  assert.ok(
    c1c2Chunks >= 1700,
    `C1+C2 toplam kalıp tespiti >= 1700 olmalı, ölçülen: ${c1c2Chunks}`
  );
  assert.ok(
    totalSentences >= 32700,
    `Toplam derlem cümle sayısı >= 32700 olmalı, ölçülen: ${totalSentences}`
  );
  assert.ok(
    totalChunks >= 17000,
    `Toplam çok kelimeli kalıp tespiti >= 17000 olmalı, ölçülen: ${totalChunks}`
  );
});

test("tts: yalnızca çevrimdışı motorlar, anında önizleme örnekleri, ses yönetimi ve eski ayar geçişi", () => {
  assert.equal(TTS_ENGINES.length, 2);
  assert.deepEqual(
    TTS_ENGINES.map((e) => e.id),
    ["local-neural", "browser"]
  );
  assert.equal(DEFAULT_TTS_ENGINE, "local-neural");
  assert.equal(DEFAULT_TTS_VOICE, "auto");
  assert.equal(DEFAULT_LOCAL_NEURAL_TR_VOICE, "tr_TR-dfki-medium");
  assert.equal(DEFAULT_ENGLISH_SETTINGS.ttsEngine, "local-neural");
  assert.equal(DEFAULT_ENGLISH_SETTINGS.ttsVoice, "auto");

  // İnternet/API anahtarı gerektiren eski motorlar artık reddedilip local-neural'a geçmeli
  assert.equal(isTtsEngineId("local-neural"), true);
  assert.equal(isTtsEngineId("browser"), true);
  assert.equal(isTtsEngineId("google-neural"), false);
  assert.equal(isTtsEngineId("gemini-hd"), false);
  assert.equal(isTtsEngineId("gemini-studio"), false);

  for (const legacyEngine of ["google-neural", "gemini-hd", "gemini-studio"]) {
    const migrated = normalizeSettings({
      ttsEngine: legacyEngine as unknown as "local-neural",
      ttsVoice: "Kore",
    });
    assert.equal(migrated.ttsEngine, "local-neural");
    assert.equal(migrated.ttsVoice, "auto");
  }

  const fromLegacy = normalizeSettings({ accent: "en-GB", rate: 0.75 });
  assert.equal(fromLegacy.ttsEngine, "local-neural");
  assert.equal(fromLegacy.ttsVoice, "auto");

  assert.equal(getPresetVoicesForEngine("local-neural").length, 7);
  assert.equal(DOWNLOADABLE_LOCAL_NEURAL_VOICES.length, 6);
  assert.equal(LOCAL_NEURAL_TR_VOICES.length, 3);
  assert.equal(ALL_DOWNLOADABLE_LOCAL_NEURAL_VOICES.length, 9);
  assert.equal(getDefaultVoiceForEngine("local-neural"), "auto");
  assert.equal(getDefaultVoiceForEngine("browser"), "auto");
  assert.equal(
    resolveVoiceForEngine("local-neural", "en_GB-alba-medium"),
    "en_GB-alba-medium"
  );
  assert.equal(resolveVoiceForEngine("local-neural", "unknown"), "auto");
  assert.equal(resolveVoiceForEngine("browser", "Samantha"), "Samantha");

  // Tüm 9 Piper sesi için indirmeden dinlenebilir gerçek MP3 örneği diskte mevcut ve geçerli olmalı
  for (const voice of ALL_DOWNLOADABLE_LOCAL_NEURAL_VOICES) {
    const url = getVoiceSampleUrl(voice.id);
    assert.equal(url, `/voice-samples/${voice.id}.mp3`);
    const diskPath = path.resolve(
      process.cwd(),
      "public",
      "voice-samples",
      `${voice.id}.mp3`
    );
    assert.equal(fs.existsSync(diskPath), true, `Örnek dosya eksik: ${diskPath}`);
    const bytes = fs.readFileSync(diskPath);
    assert.ok(bytes.length > 20_000, `Örnek dosya çok küçük: ${voice.id}`);
    assert.equal(
      detectValidatedAudioMime(bytes),
      "audio/mpeg",
      `Geçersiz MP3 imzası: ${voice.id}`
    );
  }
  assert.equal(getVoiceSampleUrl("non-existent-voice"), null);

  // Depolama özeti
  const summary = summarizeDownloadedVoices([
    "en_US-lessac-medium",
    "en_GB-alba-medium",
    "tr_TR-dfki-medium",
  ]);
  assert.deepEqual(summary, {
    count: 3,
    englishCount: 2,
    turkishCount: 1,
    estimatedMb: 189,
  });

  // Yerel nöral (Piper) otomatik aksan ve indirilmiş ses önceliği
  assert.equal(resolveLocalNeuralVoiceId("auto", "en-US", []), "en_US-lessac-medium");
  assert.equal(resolveLocalNeuralVoiceId("auto", "en-GB", []), "en_GB-alba-medium");
  assert.equal(
    resolveLocalNeuralVoiceId("auto", "en-US", ["en_US-ryan-medium"]),
    "en_US-ryan-medium"
  );
  assert.equal(
    resolveLocalNeuralVoiceId("auto", "en-GB", ["en_US-lessac-medium"]),
    "en_US-lessac-medium"
  );
  assert.equal(
    resolveLocalNeuralVoiceId("en_GB-alan-medium", "en-US", ["en_US-lessac-medium"]),
    "en_GB-alan-medium"
  );
  assert.equal(resolveLocalNeuralTurkishVoiceId(undefined, []), "tr_TR-dfki-medium");
  assert.equal(
    resolveLocalNeuralTurkishVoiceId("tr_TR-fahrettin-medium", []),
    "tr_TR-fahrettin-medium"
  );
  assert.equal(
    resolveLocalNeuralTurkishVoiceId("invalid", ["tr_TR-fettah-medium"]),
    "tr_TR-fettah-medium"
  );

  // Yerel nöral metin temizleme
  assert.equal(
    sanitizeTextForLocalNeural("  I’m “ready” — let’s\u0007 go!  "),
    'I\'m "ready" ,  let\'s go!'.replace(/\s+/g, " ")
  );

  // İstemci ses bayt doğrulaması (bozuk HTML/JSON yanıtları reddetmeli)
  const fakeWav = Buffer.alloc(128);
  fakeWav.write("RIFF", 0, "ascii");
  fakeWav.write("WAVE", 8, "ascii");
  assert.equal(detectValidatedAudioMime(fakeWav), "audio/wav");

  const fakeMp3Id3 = Buffer.concat([Buffer.from("ID3"), Buffer.alloc(128)]);
  assert.equal(detectValidatedAudioMime(fakeMp3Id3), "audio/mpeg");

  const fakeMp3Sync = Buffer.alloc(128);
  fakeMp3Sync[0] = 0xff;
  fakeMp3Sync[1] = 0xf3;
  assert.equal(detectValidatedAudioMime(fakeMp3Sync), "audio/mpeg");

  const fakeOgg = Buffer.concat([Buffer.from("OggS"), Buffer.alloc(128)]);
  assert.equal(detectValidatedAudioMime(fakeOgg), "audio/ogg");

  const fakeWebm = Buffer.concat([Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), Buffer.alloc(128)]);
  assert.equal(detectValidatedAudioMime(fakeWebm), "audio/webm");

  const fakeHtml = Buffer.from("<!doctype html><html><body>Too Many Requests - 429</body></html>".repeat(2));
  assert.equal(detectValidatedAudioMime(fakeHtml), null);
  assert.equal(detectValidatedAudioMime(Buffer.alloc(20)), null);

  const trVoicePick = selectBestVoice(
    [
      { name: "Samantha", lang: "en-US", localService: true, default: false } as SpeechSynthesisVoice,
      { name: "Yelda", lang: "tr-TR", localService: true, default: false } as SpeechSynthesisVoice,
    ],
    "tr-TR"
  );
  assert.equal(trVoicePick?.name, "Yelda");

  const exported = exportProgressJson(
    {},
    {
      ...DEFAULT_ENGLISH_SETTINGS,
      ttsEngine: "local-neural",
      ttsVoice: "en_GB-alba-medium",
    },
    createDefaultDeckCursors()
  );
  const parsed = parseProgressJson(exported);
  assert.equal(parsed.settings?.ttsEngine, "local-neural");
  assert.equal(parsed.settings?.ttsVoice, "en_GB-alba-medium");
});

test("speech: hoparlör her basışta normal (1×) ve yavaş (0.68×) arasında sırayla geçiş yapar", () => {
  assert.equal(NORMAL_SPEAK_RATE, 1);
  assert.ok(SLOW_SPEAK_RATE < 0.75 && SLOW_SPEAK_RATE >= 0.6);

  const click1 = getNextAlternatingSpeakMode(null);
  assert.equal(click1, "normal");
  assert.equal(getRateForSpeakMode(click1), NORMAL_SPEAK_RATE);

  const click2 = getNextAlternatingSpeakMode(click1);
  assert.equal(click2, "slow");
  assert.equal(getRateForSpeakMode(click2), SLOW_SPEAK_RATE);

  const click3 = getNextAlternatingSpeakMode(click2);
  assert.equal(click3, "normal");
  assert.equal(getRateForSpeakMode(click3), NORMAL_SPEAK_RATE);

  const click4 = getNextAlternatingSpeakMode(click3);
  assert.equal(click4, "slow");
  assert.equal(getRateForSpeakMode(click4), SLOW_SPEAK_RATE);
});

test("theme: mod doğrulama, sistem çözümleme, ayar normalizasyonu ve yedekleme gidiş-dönüşü", () => {
  assert.equal(isThemeMode("system"), true);
  assert.equal(isThemeMode("light"), true);
  assert.equal(isThemeMode("dark"), true);
  assert.equal(isThemeMode("oled"), false);
  assert.equal(isThemeMode(null), false);

  assert.equal(resolveEffectiveTheme("light", true), "light");
  assert.equal(resolveEffectiveTheme("light", false), "light");
  assert.equal(resolveEffectiveTheme("dark", true), "dark");
  assert.equal(resolveEffectiveTheme("dark", false), "dark");
  assert.equal(resolveEffectiveTheme("system", true), "dark");
  assert.equal(resolveEffectiveTheme("system", false), "light");

  assert.equal(DEFAULT_ENGLISH_SETTINGS.theme, "dark");
  assert.equal(normalizeSettings({}).theme, "dark");
  assert.equal(normalizeSettings({ theme: "light" }).theme, "light");
  assert.equal(normalizeSettings({ theme: "system" }).theme, "system");
  assert.equal(
    normalizeSettings({ theme: "sepia" as unknown as "dark" }).theme,
    "dark"
  );

  const exportedLight = exportProgressJson(
    {},
    { ...DEFAULT_ENGLISH_SETTINGS, theme: "light" },
    createDefaultDeckCursors()
  );
  const parsedLight = parseProgressJson(exportedLight);
  assert.equal(parsedLight.settings?.theme, "light");

  const exportedSystem = exportProgressJson(
    {},
    { ...DEFAULT_ENGLISH_SETTINGS, theme: "system" },
    createDefaultDeckCursors()
  );
  const parsedSystem = parseProgressJson(exportedSystem);
  assert.equal(parsedSystem.settings?.theme, "system");
});



