import assert from "node:assert/strict";
import test from "node:test";

import {
  createDefaultAnalysisSettingsV2,
  createEmptyDocumentV2,
  CommandBus,
} from "../document-v2";
import {
  TBDY_WIZARD_NODES,
  TBDY_SPECTRUM_WHITELIST,
  TBDY_VISIBILITY_FUNCTIONS,
  TBDY_CELL_ENABLE_FUNCTIONS,
  TBDY_SELECTION_ENABLE_FUNCTIONS,
  createTbdyWizardState,
  getVisibleWizardPages,
  selectWizardOption,
  setMapParameters,
  setStoryHeightHN,
  evaluateCellEnabled,
  evaluateCellDisplayText,
  evaluateSelectionEnabled,
  computeSiteCoefficients,
  computeDtsFromSdsAndBks,
  computeBysFromDtsAndHn,
  extractTbdyWizardSelection,
  applyTbdyWizardToAnalysisSettings,
  buildAnalysisSettingsPatchFromWizard,
  goNextPage,
  goPrevPage,
} from "./index";

test("TBDY 2018 şeması page_data_tdy2018.xml içindeki tam 32 XML düğümünü birebir sırada içerir", () => {
  assert.equal(TBDY_WIZARD_NODES.length, 32);

  const expectedOrder = [
    "DYHD",
    "YZSS",
    "harita",
    "BKS",
    "DTS",
    "HN",
    "BYS",
    "TABLE_3_4_A",
    "TABLE_3_4_B",
    "BUILDING_SYSTEM_TYPE",
    "SLAB_TYPE",
    "DIA_TYPE",
    "SUNEKLIK",
    "tmp_TABLE_4_1_A1",
    "TABLE_4_1_A1_X",
    "TABLE_4_1_A1_Y",
    "tmp_TABLE_4_1_A2",
    "TABLE_4_1_A2_X",
    "TABLE_4_1_A2_Y",
    "tmp_TABLE_4_1_A3",
    "TABLE_4_1_A3_X",
    "TABLE_4_1_A3_Y",
    "tmp_TABLE_4_1_C1",
    "TABLE_4_1_C1_X",
    "TABLE_4_1_C1_Y",
    "tmp_TABLE_4_1_C2",
    "TABLE_4_1_C2_X",
    "TABLE_4_1_C2_Y",
    "tmp_TABLE_4_1_C3",
    "TABLE_4_1_C3_X",
    "TABLE_4_1_C3_Y",
    "save",
  ];

  assert.deepEqual(
    TBDY_WIZARD_NODES.map((node) => node.name),
    expectedOrder,
  );

  // Şablon sayfaların tümü template=true ve alwaysHidden olmalı
  const templates = TBDY_WIZARD_NODES.filter((node) => node.isTemplate);
  assert.equal(templates.length, 6);
  for (const tpl of templates) {
    assert.equal(tpl.visibilityCondition, "alwaysHidden");
  }
});

test("Tam modda (full) betonarme yüksek süneklik rotası tam 15 görünür adım üretir", () => {
  let state = createTbdyWizardState({ mode: "full" });

  state = selectWizardOption(state, "DYHD", "2"); // DD-2
  state = selectWizardOption(state, "YZSS", "3"); // ZC
  state = setMapParameters(state, {
    latitude: 39.6602,
    longitude: 35.8842,
    ss: 0.72,
    s1: 0.21,
  });
  state = selectWizardOption(state, "BKS", "3"); // BKS = 3 (I = 1.0)
  state = setStoryHeightHN(state, 15.0); // H_N = 15.0 m -> DTS=1/2 -> BYS=6

  // Betonarme + Kirişli/Kaset + Yarı Rijit + Yüksek Süneklik
  state = selectWizardOption(state, "BUILDING_SYSTEM_TYPE", "1");
  state = selectWizardOption(state, "SLAB_TYPE", "1");
  state = selectWizardOption(state, "DIA_TYPE", "0");
  state = selectWizardOption(state, "SUNEKLIK", "1");

  const visibleNames = getVisibleWizardPages(state).map((p) => p.name);
  assert.equal(visibleNames.length, 15);
  assert.deepEqual(visibleNames, [
    "DYHD",
    "YZSS",
    "harita",
    "BKS",
    "DTS",
    "HN",
    "BYS",
    "TABLE_3_4_A",
    "BUILDING_SYSTEM_TYPE",
    "SLAB_TYPE",
    "DIA_TYPE",
    "SUNEKLIK",
    "TABLE_4_1_A1_X",
    "TABLE_4_1_A1_Y",
    "save",
  ]);

  // X ve Y yönü için A15 (R=7, D=2.5) ve A11 (R=8, D=3) seçelim
  state = selectWizardOption(state, "TABLE_4_1_A1_X", "50");
  state = selectWizardOption(state, "TABLE_4_1_A1_Y", "10");

  const selection = extractTbdyWizardSelection(state);
  assert.equal(selection.mode, "full");
  assert.equal(selection.dyhd, "DD-2");
  assert.equal(selection.soilClass, "ZC");
  assert.equal(selection.bks, 3);
  assert.equal(selection.importanceI, 1.0);
  assert.equal(selection.dts, "1");
  assert.equal(selection.bys, 6);
  assert.equal(selection.diaphragmMode, "semiRigid");
  assert.equal(selection.rCoefficientX, 7);
  assert.equal(selection.dCoefficientX, 2.5);
  assert.equal(selection.rCoefficientY, 8);
  assert.equal(selection.dCoefficientY, 3);
  assert.equal(selection.completed, true);
});

test("Spektrum modu (spectrum) yalnızca 4 görünür adım gösterir: DYHD, YZSS, harita, save", () => {
  assert.deepEqual(TBDY_SPECTRUM_WHITELIST, ["DYHD", "YZSS", "harita", "save"]);

  let state = createTbdyWizardState({ mode: "spectrum" });
  const visible = getVisibleWizardPages(state).map((p) => p.name);
  assert.deepEqual(visible, ["DYHD", "YZSS", "harita", "save"]);

  state = selectWizardOption(state, "DYHD", "2");
  state = goNextPage(state);
  assert.equal(state.currentPageName, "YZSS");
  state = selectWizardOption(state, "YZSS", "4"); // ZD
  state = goNextPage(state);
  assert.equal(state.currentPageName, "harita");
  state = setMapParameters(state, {
    latitude: 41.0082,
    longitude: 28.9784,
    ss: 1.05,
    s1: 0.29,
  });
  state = goNextPage(state);
  assert.equal(state.currentPageName, "save");

  const back = goPrevPage(state);
  assert.equal(back.currentPageName, "harita");
});

test("BYS = 1 yüksek bina durumunda TABLE_3_4_B görünür, TABLE_3_4_A gizlenir ve A1/A2 metinleri BYS = 1 olur", () => {
  let state = createTbdyWizardState({ mode: "full" });
  state = selectWizardOption(state, "DYHD", "2");
  state = selectWizardOption(state, "YZSS", "3");
  state = setMapParameters(state, { latitude: 40, longitude: 29, ss: 0.9, s1: 0.25 });
  state = selectWizardOption(state, "BKS", "3");
  state = setStoryHeightHN(state, 75.0); // DTS=1, H_N > 70 -> BYS = 1

  assert.equal(state.selections.BYS?.id, "1");
  assert.equal(TBDY_VISIBILITY_FUNCTIONS.table_3_4_BYS_ge_2(state), false);
  assert.equal(TBDY_VISIBILITY_FUNCTIONS.table_3_4_BYS_eq_1(state), true);

  state = selectWizardOption(state, "BUILDING_SYSTEM_TYPE", "1");
  state = selectWizardOption(state, "SLAB_TYPE", "1");
  state = selectWizardOption(state, "DIA_TYPE", "0");

  // BYS=1 iken Sınırlı Süneklik yasaktır; DTS=1 iken Karma da yasaktır
  assert.equal(evaluateSelectionEnabled(state, "SUNEKLIK", "0"), false);
  assert.equal(evaluateSelectionEnabled(state, "SUNEKLIK", "2"), false);
  assert.equal(evaluateSelectionEnabled(state, "SUNEKLIK", "1"), true);

  state = selectWizardOption(state, "SUNEKLIK", "1");
  const visible = getVisibleWizardPages(state).map((p) => p.name);
  assert.ok(visible.includes("TABLE_3_4_B"));
  assert.ok(!visible.includes("TABLE_3_4_A"));

  // A1 satır 0 (A11) ve satır 5 (A16) BYS=1'de pasif, satır 1..4 aktif
  assert.equal(evaluateCellEnabled(state, "TABLE_4_1_A1_X", 1, 0), false);
  assert.equal(evaluateCellEnabled(state, "TABLE_4_1_A1_X", 1, 1), true);
  assert.equal(evaluateCellEnabled(state, "TABLE_4_1_A1_X", 1, 5), false);
  assert.equal(evaluateCellDisplayText(state, "TABLE_4_1_A1_X", 1, "BYS ≥ 2"), "BYS = 1");
});

test("Koşullu görünürlük, hücre aktiflik ve seçim aktiflik fonksiyonları tdy2018.js kurallarını birebir korur", () => {
  // 1) Nervür döşeme (SLAB_TYPE=2): yalnızca BYS >= 6 iken aktif; Yüksek Süneklik pasif
  let state = createTbdyWizardState({ mode: "full" });
  state = selectWizardOption(state, "DYHD", "2");
  state = selectWizardOption(state, "YZSS", "3");
  state = setMapParameters(state, { latitude: 39.9, longitude: 32.8, ss: 0.4, s1: 0.12 });
  state = selectWizardOption(state, "BKS", "3"); // SDS = 0.4 * 1.3 = 0.52 -> DTS = 2
  state = setStoryHeightHN(state, 20.0); // DTS=2, 17.5 < 20 <= 28 -> BYS = 5

  assert.equal(state.selections.DTS?.id, "2");
  assert.equal(state.selections.BYS?.id, "5");
  state = selectWizardOption(state, "BUILDING_SYSTEM_TYPE", "1");

  // BYS=5 iken Nervür pasif
  assert.equal(TBDY_SELECTION_ENABLE_FUNCTIONS.selectionEnableFunc_SlabTypeNervur(state), false);

  // H_N = 14 m -> BYS = 6 -> Nervür aktif
  state = setStoryHeightHN(state, 14.0);
  assert.equal(state.selections.BYS?.id, "6");
  assert.equal(TBDY_SELECTION_ENABLE_FUNCTIONS.selectionEnableFunc_SlabTypeNervur(state), true);

  state = selectWizardOption(state, "SLAB_TYPE", "2"); // Nervür
  // Nervürde Tam Rijit Diyafram pasif, Yüksek Süneklik pasif
  assert.equal(TBDY_SELECTION_ENABLE_FUNCTIONS.selectionEnableFunc_TamRijitDiyafram(state), false);
  assert.equal(TBDY_SELECTION_ENABLE_FUNCTIONS.selectionEnableFunc_YuksekSuneklik(state), false);
  assert.equal(TBDY_SELECTION_ENABLE_FUNCTIONS.selectionEnableFunc_KarmaSuneklik(state), true);
  // Nervür + DTS=2 -> Sınırlı Süneklik pasif (issue #7847)
  assert.equal(TBDY_SELECTION_ENABLE_FUNCTIONS.selectionEnableFunc_SinirliSuneklik(state), false);

  state = selectWizardOption(state, "DIA_TYPE", "0");
  state = selectWizardOption(state, "SUNEKLIK", "2"); // Karma
  assert.equal(TBDY_VISIBILITY_FUNCTIONS.betonarme_karma_suneklik(state), true);
  assert.equal(TBDY_VISIBILITY_FUNCTIONS.betonarme_yuksek_suneklik(state), false);

  // TABLE_4_1_A2: Nervür (slab_type=2) iken satır 0-1 pasif, satır 2-3 (A23/A24) aktif
  assert.equal(TBDY_CELL_ENABLE_FUNCTIONS.cellEnableFunc_TABLE_4_1_A2(state, 1, 0), false);
  assert.equal(TBDY_CELL_ENABLE_FUNCTIONS.cellEnableFunc_TABLE_4_1_A2(state, 1, 2), true);
  assert.equal(TBDY_CELL_ENABLE_FUNCTIONS.cellEnableFunc_TABLE_4_1_A2(state, 1, 3), true);

  // 2) Çelik (BUILDING_SYSTEM_TYPE = 2): SLAB_TYPE gizlenir, Tam Rijit Diyafram aktif
  const steelState = selectWizardOption(state, "BUILDING_SYSTEM_TYPE", "2");
  assert.equal(TBDY_VISIBILITY_FUNCTIONS.SLAB_TYPE_visibility(steelState), false);
  assert.equal(TBDY_SELECTION_ENABLE_FUNCTIONS.selectionEnableFunc_TamRijitDiyafram(steelState), true);
});

test("Tablo 3.4_A, 3.4_B, BYS, DTS ve Tablo 4.1_A3 hücre aktiflik sınır vakaları doğru çalışır", () => {
  // BKS=1 + SDS=0.80 -> DTS=1a; H_N=45 -> BYS=3
  let state = createTbdyWizardState({ mode: "full" });
  state = selectWizardOption(state, "DYHD", "2");
  state = selectWizardOption(state, "YZSS", "2"); // ZB (Fs=0.9)
  state = setMapParameters(state, { latitude: 38.4, longitude: 27.1, ss: 0.9, s1: 0.25 }); // SDS=0.81 -> DTS=1a
  state = selectWizardOption(state, "BKS", "1");
  state = setStoryHeightHN(state, 45.0); // DTS=1a, 42<45<=56 -> BYS=3

  assert.equal(state.selections.DTS?.id, "1a");
  assert.equal(state.selections.BYS?.id, "3");

  // DTS sütunu: BKS=1 -> sütun 1 aktif, sütun 2 pasif
  assert.equal(TBDY_CELL_ENABLE_FUNCTIONS.cellEnableFunc_DTS(state, 1, 0), true);
  assert.equal(TBDY_CELL_ENABLE_FUNCTIONS.cellEnableFunc_DTS(state, 2, 0), false);

  // BYS sütunu: DTS=1a -> sütun 1 aktif, sütun 2-3 pasif
  assert.equal(TBDY_CELL_ENABLE_FUNCTIONS.cellEnableFunc_BYS(state, 1, 0), true);
  assert.equal(TBDY_CELL_ENABLE_FUNCTIONS.cellEnableFunc_BYS(state, 2, 0), false);

  // TABLE_3_4_A: BYS=3 ve DTS=1a -> İleri Performans (sütun 3-4) aktif, Normal (sütun 1-2) pasif
  assert.equal(TBDY_CELL_ENABLE_FUNCTIONS.cellEnableFunc_TABLE_3_4_A(state, 1, 1), false);
  assert.equal(TBDY_CELL_ENABLE_FUNCTIONS.cellEnableFunc_TABLE_3_4_A(state, 3, 1), true);

  // DTS=1a ve BYS<=6 iken karma ve sınırlı süneklik kapalı
  state = selectWizardOption(state, "BUILDING_SYSTEM_TYPE", "1");
  state = selectWizardOption(state, "SLAB_TYPE", "1");
  assert.equal(TBDY_SELECTION_ENABLE_FUNCTIONS.selectionEnableFunc_KarmaSuneklik(state), false);
  assert.equal(TBDY_SELECTION_ENABLE_FUNCTIONS.selectionEnableFunc_SinirliSuneklik(state), false);

  // Düşük deprem DTS=4, BYS=7 (H_N=12 m) -> A3 satır 0 (A31) aktif
  let lowSeismic = createTbdyWizardState({ mode: "full" });
  lowSeismic = selectWizardOption(lowSeismic, "DYHD", "2");
  lowSeismic = selectWizardOption(lowSeismic, "YZSS", "1"); // ZA (Fs=0.8)
  lowSeismic = setMapParameters(lowSeismic, { latitude: 37.8, longitude: 32.5, ss: 0.3, s1: 0.08 }); // SDS=0.24 -> DTS=4
  lowSeismic = selectWizardOption(lowSeismic, "BKS", "3");
  lowSeismic = setStoryHeightHN(lowSeismic, 12.0); // DTS=4, 10.5<12<=17.5 -> BYS=7
  lowSeismic = selectWizardOption(lowSeismic, "BUILDING_SYSTEM_TYPE", "1");
  lowSeismic = selectWizardOption(lowSeismic, "SLAB_TYPE", "1");
  lowSeismic = selectWizardOption(lowSeismic, "DIA_TYPE", "0");
  lowSeismic = selectWizardOption(lowSeismic, "SUNEKLIK", "0"); // Sınırlı
  assert.equal(TBDY_VISIBILITY_FUNCTIONS.betonarme_sinirli_suneklik(lowSeismic), true);
  assert.equal(TBDY_CELL_ENABLE_FUNCTIONS.cellEnableFunc_TABLE_4_1_A3(lowSeismic, 1, 0), true);
  assert.equal(TBDY_CELL_ENABLE_FUNCTIONS.cellEnableFunc_TABLE_4_1_A3(lowSeismic, 1, 1), true);
});

test("dirtyPages zinciri: BKS değiştirildiğinde DTS ve sonraki seçimler temizlenir, harita koordinatları korunur", () => {
  let state = createTbdyWizardState({ mode: "full" });
  state = selectWizardOption(state, "DYHD", "2");
  state = selectWizardOption(state, "YZSS", "3");
  state = setMapParameters(state, { latitude: 39.66, longitude: 35.88, ss: 0.7, s1: 0.2 });
  state = selectWizardOption(state, "BKS", "3");
  state = setStoryHeightHN(state, 15.0);
  state = selectWizardOption(state, "BUILDING_SYSTEM_TYPE", "1");

  // DYHD değiştiğinde dirtyPages ["harita", "TABLE_3_4_A", "TABLE_3_4_B"] -> harita ve sonrası sıfırlanır
  const afterDyhdChange = selectWizardOption(state, "DYHD", "1");
  assert.equal(afterDyhdChange.selections.DYHD?.id, "1");
  assert.equal(afterDyhdChange.selections.YZSS?.id, "3"); // harita öncesinde, korunur
  assert.equal(afterDyhdChange.selections.harita, undefined);
  assert.equal(afterDyhdChange.selections.BUILDING_SYSTEM_TYPE, undefined);
  // Harita koordinatları (keep) korunmalı
  assert.equal(afterDyhdChange.keptCoordinates?.latitude, 39.66);
  assert.equal(afterDyhdChange.keptCoordinates?.longitude, 35.88);
});

test("Çevrimdışı Fs/F1 zemin katsayısı hesabı ve HsyncadDocumentV2 AnalysisSettingsV2 bağlantısı (Katman 3 source=user|document)", () => {
  const coeffZC = computeSiteCoefficients("ZC", 0.75, 0.25);
  assert.ok(coeffZC.fs > 1.1 && coeffZC.fs < 1.3);
  assert.ok(coeffZC.f1 > 1.4 && coeffZC.f1 < 1.6);
  assert.equal(computeDtsFromSdsAndBks(0.85, 1), "1a");
  assert.equal(computeDtsFromSdsAndBks(0.42, 3), "3");
  assert.equal(computeBysFromDtsAndHn("1", 15), 6);
  assert.equal(computeBysFromDtsAndHn("4", 10), 8);

  let state = createTbdyWizardState({ mode: "full" });
  state = selectWizardOption(state, "DYHD", "2");
  state = selectWizardOption(state, "YZSS", "3");
  state = setMapParameters(state, { latitude: 39.66, longitude: 35.88, ss: 0.72, s1: 0.21 });
  state = selectWizardOption(state, "BKS", "3");
  state = setStoryHeightHN(state, 15.0);
  state = selectWizardOption(state, "BUILDING_SYSTEM_TYPE", "1");
  state = selectWizardOption(state, "SLAB_TYPE", "1");
  state = selectWizardOption(state, "DIA_TYPE", "0");
  state = selectWizardOption(state, "SUNEKLIK", "1");
  state = selectWizardOption(state, "TABLE_4_1_A1_X", "50"); // R=7, D=2.5
  state = selectWizardOption(state, "TABLE_4_1_A1_Y", "50"); // R=7, D=2.5

  const selection = extractTbdyWizardSelection(state);
  const currentSettings = createDefaultAnalysisSettingsV2();
  const nextSettings = applyTbdyWizardToAnalysisSettings(selection, currentSettings, "user");

  assert.equal(nextSettings.tabs.tbdySeismic.soilClass.value, "ZC");
  assert.equal(nextSettings.tabs.tbdySeismic.soilClass.source, "user");
  assert.equal(nextSettings.tabs.tbdySeismic.rCoefficientX.value, 7);
  assert.equal(nextSettings.tabs.tbdySeismic.dCoefficientX.value, 2.5);
  assert.equal(nextSettings.tabs.tbdySeismic.wizardCompleted.value, true);
  assert.equal(nextSettings.tabs.diaphragm.mode.value, "semiRigid");
  assert.equal(nextSettings.tabs.foundationSoil.soilClass.value, "ZC");
  assert.equal(nextSettings.tabs.foundationSoil.soilClass.source, "user");

  // CommandBus üzerinden belgeye atomik uygulama
  const doc = createEmptyDocumentV2();
  const bus = new CommandBus(doc);
  const patch = buildAnalysisSettingsPatchFromWizard(selection, bus.getDocument().graph.analysisSettings, "document");
  const updatedDoc = bus.applyCommand({ type: "UpdateAnalysisSettings", patch });
  assert.equal(updatedDoc.graph.analysisSettings.tabs.tbdySeismic.bks.value, 3);
  assert.equal(updatedDoc.graph.analysisSettings.tabs.tbdySeismic.bks.source, "document");
  assert.equal(updatedDoc.graph.analysisSettings.tabs.tbdySeismic.bys.value, 6);
});
