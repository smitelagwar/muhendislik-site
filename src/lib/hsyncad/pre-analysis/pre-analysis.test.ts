import assert from "node:assert/strict";
import test from "node:test";

import {
  EXACT_TF_TO_KN,
  createEmptyDocumentV2,
  createShearWallOpeningV2,
  createStandardConcreteMaterialV2,
  createStandardSteelMaterialV2,
  knownFact,
  type BandBeamEntityV2,
  type BeamEntityV2,
  type ColumnEntityV2,
  type HsyncadDocumentV2,
  type RaftFoundationV2,
  type ShearWallEntityV2,
  type SlabEntityV2,
} from "../document-v2";
import { computeSiteCoefficients } from "../tbdy-wizard";
import {
  FAST_3D_PRE_ANALYSIS_DISCLAIMER_TR,
  PRE_ANALYSIS_STATUS_COLORS_ADR055,
  computeTbdyElasticSpectralAcceleration,
  computeTbdyReductionFactorRa,
  runFast3DPreAnalysis,
} from "./pre-analysis-engine";

function applyStandardLayer3(doc: HsyncadDocumentV2, qtTfM2 = 28): void {
  doc.graph.materials = [
    createStandardConcreteMaterialV2("C25/30", "mat-c25", "user"),
    createStandardSteelMaterialV2("B420C", "mat-b420c", "user"),
  ];
  const site = computeSiteCoefficients("ZC", 0.92, 0.24);
  const tbdy = doc.graph.analysisSettings.tabs.tbdySeismic;
  tbdy.ss = knownFact(0.92, "user", "accepted");
  tbdy.s1 = knownFact(0.24, "user", "accepted");
  tbdy.soilClass = knownFact("ZC", "user", "accepted");
  tbdy.sds = knownFact(site.sds, "user", "accepted");
  tbdy.sd1 = knownFact(site.sd1, "user", "accepted");
  tbdy.bks = knownFact(3, "user", "accepted");
  tbdy.importanceI = knownFact(1.0, "user", "accepted");
  tbdy.liveLoadParticipationN = knownFact(0.3, "user", "accepted");
  tbdy.rCoefficientX = knownFact(7, "user", "accepted");
  tbdy.rCoefficientY = knownFact(6, "user", "accepted");
  tbdy.dCoefficientX = knownFact(2.5, "user", "accepted");
  tbdy.dCoefficientY = knownFact(2.5, "user", "accepted");
  tbdy.dts = knownFact("1", "document", "accepted");
  tbdy.bys = knownFact(8, "document", "accepted");
  tbdy.wizardCompleted = knownFact(true, "user", "accepted");

  const soil = doc.graph.analysisSettings.tabs.foundationSoil;
  soil.koKnM3 = knownFact(3200 * EXACT_TF_TO_KN, "user", "accepted");
  soil.qtKnM2 = knownFact(qtTfM2 * EXACT_TF_TO_KN, "user", "accepted");
  soil.soilClass = knownFact("ZC", "user", "accepted");
}

function buildTwoStorySymmetricFrame(qtTfM2 = 28): HsyncadDocumentV2 {
  const doc = createEmptyDocumentV2({
    documentId: "pre-analysis-2f-frame",
    name: "2 Katlı Simetrik Çerçeve + Radye",
    floorHeightM: 3.0,
  });
  doc.graph.floors = [
    {
      id: "floor-0",
      nativeId: null,
      name: "Zemin Kat",
      index: 0,
      elevationM: 0,
      heightM: 3.1,
      architecturalOffsetM: 0,
      isRigidX: false,
      isRigidY: false,
      isBasement: false,
      isElevatorMachineRoom: false,
      liveLoadParticipationN: knownFact(0.3, "user"),
    },
    {
      id: "floor-1",
      nativeId: null,
      name: "1. Normal Kat",
      index: 1,
      elevationM: 3.1,
      heightM: 3.0,
      architecturalOffsetM: 0,
      isRigidX: false,
      isRigidY: false,
      isBasement: false,
      isElevatorMachineRoom: false,
      liveLoadParticipationN: knownFact(0.3, "user"),
    },
  ];
  applyStandardLayer3(doc, qtTfM2);

  const pts = [
    { tag: "S01", x: 0, y: 0 },
    { tag: "S02", x: 4.5, y: 0 },
    { tag: "S03", x: 9.0, y: 0 },
    { tag: "S04", x: 0, y: 4.0 },
    { tag: "S05", x: 4.5, y: 4.0 },
    { tag: "S06", x: 9.0, y: 4.0 },
  ];

  for (const fl of doc.graph.floors) {
    const p = fl.index === 0 ? "z" : "n1";
    const s = fl.index === 0 ? 100 : 200;

    for (const c of pts) {
      const col: ColumnEntityV2 = {
        id: `col-${p}-${c.tag.toLowerCase()}`,
        nativeId: null,
        kind: "column",
        name: c.tag,
        floorId: fl.id,
        materialId: "mat-c25",
        layer: "Kolon",
        sectionKind: "rect",
        position: { x: c.x, y: c.y },
        bM: 0.45,
        hM: 0.45,
        rotationRad: 0,
        anchorMode: "center",
        eccentricityXM: 0,
        eccentricityYM: 0,
        worldLockedFaces: null,
        baseOffsetM: 0,
        topOffsetM: 0,
        heightOverrideM: null,
        leanXM: 0,
        leanYM: 0,
        support: { restrained: [true, true, true, true, true, true], stiffness: null },
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      };
      doc.graph.columns.push(col);
    }

    const mkBeam = (
      id: string,
      name: string,
      sx: number,
      sy: number,
      ex: number,
      ey: number,
      sc: string,
      ec: string,
    ): BeamEntityV2 => ({
      id,
      nativeId: null,
      kind: "beam",
      role: "primary",
      name,
      floorId: fl.id,
      materialId: "mat-c25",
      layer: "Kiriş",
      start: { x: sx, y: sy },
      end: { x: ex, y: ey },
      bM: 0.25,
      hM: 0.5,
      align: "center",
      eccentricityM: 0,
      worldLockedFace: null,
      topOffsetM: 0,
      endTopOffsetM: 0,
      curveSagittaM: 0,
      isInverted: false,
      connections: {
        start: { kind: "column", entityId: `col-${p}-${sc}` },
        end: { kind: "column", entityId: `col-${p}-${ec}` },
      },
      wallLoadSpec: null,
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    });

    doc.graph.beams.push(
      mkBeam(`beam-k${s + 1}`, `K${s + 1}`, 0, 0, 4.5, 0, "s01", "s02"),
      mkBeam(`beam-k${s + 2}`, `K${s + 2}`, 4.5, 0, 9.0, 0, "s02", "s03"),
      mkBeam(`beam-k${s + 3}`, `K${s + 3}`, 0, 4, 4.5, 4, "s04", "s05"),
      mkBeam(`beam-k${s + 4}`, `K${s + 4}`, 4.5, 4, 9.0, 4, "s05", "s06"),
      mkBeam(`beam-k${s + 5}`, `K${s + 5}`, 0, 0, 0, 4, "s01", "s04"),
      mkBeam(`beam-k${s + 6}`, `K${s + 6}`, 4.5, 0, 4.5, 4, "s02", "s05"),
      mkBeam(`beam-k${s + 7}`, `K${s + 7}`, 9.0, 0, 9.0, 4, "s03", "s06"),
    );

    const slab1: SlabEntityV2 = {
      id: `slab-${p}-d01`,
      nativeId: null,
      kind: "slab",
      slabSystem: "plate",
      name: "D01",
      floorId: fl.id,
      materialId: "mat-c25",
      layer: "Döşeme",
      contour: [{ x: 0, y: 0 }, { x: 4.5, y: 0 }, { x: 4.5, y: 4 }, { x: 0, y: 4 }],
      boundaryElementIds: [`beam-k${s + 1}`, `beam-k${s + 6}`, `beam-k${s + 3}`, `beam-k${s + 5}`],
      thicknessM: 0.15,
      topOffsetM: 0,
      cantileverEdges: [],
      deadFinishLoadKnM2: knownFact(1.5, "user"),
      liveLoadKnM2: knownFact(2.0, "user"),
      designAxisIds: [],
      openingIds: [],
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    };
    const slab2: SlabEntityV2 = {
      ...slab1,
      id: `slab-${p}-d02`,
      name: "D02",
      contour: [{ x: 4.5, y: 0 }, { x: 9.0, y: 0 }, { x: 9.0, y: 4 }, { x: 4.5, y: 4 }],
      boundaryElementIds: [`beam-k${s + 2}`, `beam-k${s + 7}`, `beam-k${s + 4}`, `beam-k${s + 6}`],
    };
    doc.graph.slabs.push(slab1, slab2);
  }

  const raft: RaftFoundationV2 = {
    id: "raft-rd01",
    nativeId: null,
    kind: "foundation",
    foundationKind: "raft",
    name: "RD01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Radye",
    contour: [{ x: -0.5, y: -0.5 }, { x: 9.5, y: -0.5 }, { x: 9.5, y: 4.5 }, { x: -0.5, y: 4.5 }],
    thicknessM: 0.55,
    ampatmanM: 0.3,
    meshTargetM: 0.5,
    momentAngleDeg: 0,
    subgradeReactionKoKnM3: knownFact(3200 * EXACT_TF_TO_KN, "user"),
    bearingCapacityQtKnM2: knownFact(qtTfM2 * EXACT_TF_TO_KN, "user"),
    isBeamSupported: false,
    designAxisIds: [],
    openingIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  doc.graph.foundations.push(raft);

  return doc;
}

test("Hızlı 3B Ön Analiz: <50 ms sürede TBDY 2018 spektrum, periyot, kat kesmesi ve ADR-055 haritası üretir", () => {
  const doc = buildTwoStorySymmetricFrame();
  const report = runFast3DPreAnalysis(doc);

  assert.ok(report.elapsedMs < 50, `Ön analiz < 50 ms olmalı (gerçekleşen=${report.elapsedMs} ms)`);
  assert.equal(report.disclaimerTr, FAST_3D_PRE_ANALYSIS_DISCLAIMER_TR);
  assert.equal(report.solveBlocked, false);
  assert.equal(report.seismic.missingLayer3Fields.length, 0);
  assert.equal(report.seismic.soilClass, "ZC");
  assert.ok(report.seismic.fs > 1.0 && report.seismic.f1 > 1.0);
  assert.ok(report.seismic.periodTxSec > 0.05 && report.seismic.periodTxSec < 1.5);
  assert.ok(report.seismic.periodTySec > 0.05 && report.seismic.periodTySec < 1.5);
  assert.ok(report.seismic.baseShearXKn >= report.seismic.minBaseShearKn);
  assert.ok(report.seismic.baseShearYKn >= report.seismic.minBaseShearKn);

  // Simetrik planda Xm≈Xr≈4.50, Ym≈Yr≈2.00 ve burulma uyarısı yok
  assert.equal(report.floors.length, 2);
  for (const fl of report.floors) {
    assert.ok(Math.abs(fl.eccentricityXM) < 0.05, `Simetrik planda ex≈0 olmalı (${fl.eccentricityXM})`);
    assert.ok(Math.abs(fl.eccentricityYM) < 0.05, `Simetrik planda ey≈0 olmalı (${fl.eccentricityYM})`);
    assert.equal(fl.torsionalIrregularityWarning, false);
    assert.ok(fl.storyShearXKn > 0);
  }
  assert.ok(report.floors[0]!.storyShearXKn > report.floors[1]!.storyShearXKn);

  // ADR-055 3B durum haritası tüm elemanları kapsar
  assert.equal(Object.keys(report.statusMap3D).length, report.elements.length);
  assert.equal(
    report.summaryCounts.total,
    report.summaryCounts.yeterli + report.summaryCounts.uyari + report.summaryCounts.yetersiz,
  );
  for (const entry of Object.values(report.statusMap3D)) {
    assert.equal(entry.colorHex, PRE_ANALYSIS_STATUS_COLORS_ADR055[entry.status]);
  }
});

test("Hızlı 3B Ön Analiz determinizm: eleman sırası değişse bile physicsHash, solveHash ve preAnalysisHash birebir aynıdır", () => {
  const docA = buildTwoStorySymmetricFrame();
  const docB = structuredClone(docA);
  docB.graph.columns.reverse();
  docB.graph.beams.reverse();
  docB.graph.slabs.reverse();

  const repA = runFast3DPreAnalysis(docA);
  const repB = runFast3DPreAnalysis(docB);

  assert.equal(repA.physicsHash, repB.physicsHash);
  assert.equal(repA.solveHash, repB.solveHash);
  assert.equal(repA.preAnalysisHash, repB.preAnalysisHash);
  assert.equal(repA.seismic.periodTxSec, repB.seismic.periodTxSec);
  assert.equal(repA.seismic.baseShearXKn, repB.seismic.baseShearXKn);
});

test("BAND (Bant Kiriş Δ=0) eklenmesi kat rijitliğini, periyodu ve deprem kesme kuvvetini kesinlikle değiştirmez", () => {
  const baseDoc = buildTwoStorySymmetricFrame();
  const baseRep = runFast3DPreAnalysis(baseDoc);

  const withBandDoc = structuredClone(baseDoc);
  const band: BandBeamEntityV2 = {
    id: "band-z-01",
    nativeId: null,
    kind: "band",
    bandType: "outer",
    name: "BAND01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Bant Kiriş",
    start: { x: 0.5, y: 2.0 },
    end: { x: 8.5, y: 2.0 },
    bM: 0.6,
    hM: 0.15,
    femStiffnessContribution: 0,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  withBandDoc.graph.bandBeams.push(band);

  const bandRep = runFast3DPreAnalysis(withBandDoc);
  assert.equal(bandRep.constructiveBandCount, 1);
  assert.equal(bandRep.seismic.periodTxSec, baseRep.seismic.periodTxSec);
  assert.equal(bandRep.seismic.periodTySec, baseRep.seismic.periodTySec);
  assert.equal(bandRep.seismic.baseShearXKn, baseRep.seismic.baseShearXKn);
  assert.equal(bandRep.floors[0]!.lateralStiffnessXKnPerM, baseRep.floors[0]!.lateralStiffnessXKnPerM);
  assert.equal(bandRep.statusMap3D["band-z-01"]!.status, "YETERLI");
});

test("Perde boşlukları v=0 (kapı çentiği) vs v>0 (pencere iç halkası) ayrı işlenir ve asimetrik perde TBDY A1 burulma uyarısı üretir", () => {
  const docDoor = buildTwoStorySymmetricFrame();
  const wallTemplate: ShearWallEntityV2 = {
    id: "wall-z-p01",
    nativeId: null,
    kind: "shearWall",
    name: "P01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Perde",
    start: { x: 0.0, y: 0.0 },
    end: { x: 0.0, y: 4.0 },
    thicknessM: 0.3,
    heightOverrideM: null,
    baseOffsetM: 0,
    topOffsetM: 0,
    align: "center",
    eccentricityM: 0,
    worldLockedFace: null,
    groupCoreId: null,
    isShortHeadWall: false,
    isSubasman: false,
    isBasementPerimeter: false,
    soilWaterLoad4431: null,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  docDoor.graph.shearWalls.push(wallTemplate);
  const docWin = structuredClone(docDoor);

  // Aynı 1.0 x 1.5 m alan: biri v=0 kapı çentiği, diğeri v=1.0 pencere iç halkası
  docDoor.graph.openings.push(
    createShearWallOpeningV2({
      id: "op-door",
      name: "KAPI1",
      floorId: "floor-0",
      hostId: "wall-z-p01",
      uOffsetM: 1.5,
      vBottomM: 0,
      widthM: 1.0,
      heightM: 1.5,
    }),
  );
  docWin.graph.openings.push(
    createShearWallOpeningV2({
      id: "op-win",
      name: "PENCERE1",
      floorId: "floor-0",
      hostId: "wall-z-p01",
      uOffsetM: 1.5,
      vBottomM: 1.0,
      widthM: 1.0,
      heightM: 1.5,
    }),
  );

  const repDoor = runFast3DPreAnalysis(docDoor);
  const repWin = runFast3DPreAnalysis(docWin);

  const doorInfo = repDoor.shearWallOpenings.find((w) => w.wallId === "wall-z-p01")!;
  const winInfo = repWin.shearWallOpenings.find((w) => w.wallId === "wall-z-p01")!;
  assert.equal(doorInfo.bottomNotchV0Count, 1);
  assert.equal(doorInfo.interiorHoleVPosCount, 0);
  assert.equal(winInfo.bottomNotchV0Count, 0);
  assert.equal(winInfo.interiorHoleVPosCount, 1);
  assert.ok(
    doorInfo.stiffnessReductionFactor < winInfo.stiffnessReductionFactor,
    "Taban kapı çentiği (v=0) perde rijitliğini iç pencereden (v>0) daha fazla azaltmalı",
  );

  // Tek kenarda (x=0) rijit perde -> Xr sola kayar ve Y yönü depremde TBDY A1 burulma düzensizliği uyarısı üretir!
  const zFloor = repWin.floors[0]!;
  assert.ok(zFloor.stiffnessCenterM.x < zFloor.massCenterM.x - 1.5, "Rijitlik merkezi perde tarafına kaymalı");
  assert.ok(zFloor.etaBiMax > 1.2, `ηbi > 1.20 beklenir (gerçekleşen=${zFloor.etaBiMax})`);
  assert.equal(zFloor.torsionalIrregularityWarning, true);
  assert.ok(repWin.warningsTr.some((w) => w.includes("burulma")));
});

test("ADR-055 yetersiz eleman tespiti: ince döşeme ve düşük zemin taşıma gücü (qt) kırmızı YETERSIZ döndürür", () => {
  // Düşük zemin taşıma gücü (qt = 3 tf/m² ≈ 29.4 kN/m²) ve aşırı ince döşeme (h = 0.08 m)
  const doc = buildTwoStorySymmetricFrame(3);
  doc.graph.slabs[0]!.thicknessM = 0.08;

  const rep = runFast3DPreAnalysis(doc);
  const thinSlab = rep.elements.find((e) => e.elementId === doc.graph.slabs[0]!.id)!;
  const raft = rep.elements.find((e) => e.elementId === "raft-rd01")!;

  assert.equal(thinSlab.status, "YETERSIZ");
  assert.equal(thinSlab.colorHex, PRE_ANALYSIS_STATUS_COLORS_ADR055.YETERSIZ);
  assert.ok(thinSlab.utilizationRatio > 1.0);

  assert.equal(raft.status, "YETERSIZ");
  assert.equal(raft.colorHex, "#dc2626");
  assert.ok(raft.utilizationRatio > 1.0);
  assert.ok(rep.summaryCounts.yetersiz >= 2);
});

test("TBDY 2018 spektrum yardımcıları ve boş belge sınır durumu güvenli ve NaN'sız çalışır", () => {
  // Sae(T) & Ra(T) 4 bölge doğrulaması
  const sds = 1.1;
  const sd1 = 0.36;
  const tb = sd1 / sds;
  assert.ok(computeTbdyElasticSpectralAcceleration(0, sds, sd1) < sds);
  assert.equal(computeTbdyElasticSpectralAcceleration(tb * 0.5, sds, sd1), sds);
  assert.ok(computeTbdyElasticSpectralAcceleration(1.0, sds, sd1) < sds);
  assert.ok(computeTbdyElasticSpectralAcceleration(8.0, sds, sd1) < computeTbdyElasticSpectralAcceleration(6.0, sds, sd1));
  assert.equal(computeTbdyReductionFactorRa(tb + 0.5, tb, 7, 2.5, 1.0), 7);
  assert.ok(computeTbdyReductionFactorRa(tb * 0.5, tb, 7, 2.5, 1.0) < 7);

  // Boş belge: çökmez, NaN üretmez, eksik Katman-3 alanlarını açıkça bildirir
  const emptyDoc = createEmptyDocumentV2({ name: "Boş Model" });
  const rep = runFast3DPreAnalysis(emptyDoc);
  assert.equal(rep.elements.length, 0);
  assert.equal(rep.seismic.periodTxSec, 0);
  assert.equal(rep.seismic.baseShearXKn, 0);
  assert.ok(rep.seismic.missingLayer3Fields.length > 0);
  assert.ok(rep.preAnalysisHash.length === 64);
});
