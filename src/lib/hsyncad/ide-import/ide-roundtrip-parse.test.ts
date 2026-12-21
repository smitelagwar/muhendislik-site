import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

import {
  createEmptyDocumentV2,
  createShearWallOpeningV2,
  knownFact,
  type HsyncadDocumentV2,
  type RaftFoundationV2,
  type ShearWallEntityV2,
  type SlabEntityV2,
  type StairEntityV2,
} from "../document-v2";
import { compileDocumentToIde10, compileDocumentToIde11 } from "../authoring";
import { sealIdeCarrierHeader } from "./ide-binary-codec";
import { parseIde10, type IdeProject } from "./index";

const FIXED_TIMESTAMP = 1765654306;
const close = (actual: number, expected: number, eps = 1e-6) => {
  assert.ok(Math.abs(actual - expected) <= eps, `expected ${expected}, got ${actual}`);
};
function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const ab = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(ab).set(bytes);
  return ab;
}

function assertAccounting(project: IdeProject): void {
  const c = project.coverage;
  assert.equal(c.candidateRecords, c.decodedRecords + c.unsupportedRecords + c.holeRecords + c.rejectedCandidates);
  assert.equal(c.decodedRecords, project.elements.length);
  assert.equal(Object.values(c.byType).reduce((sum, n) => sum + n, 0), c.decodedRecords);
  assert.equal(Object.values(c.unsupportedTypes).reduce((sum, n) => sum + n, 0), c.unsupportedRecords);
  assert.equal(new Set(project.elements.map((e) => e.id)).size, project.elements.length);
}

function buildRoundtripFixtureDoc(): HsyncadDocumentV2 {
  const doc = createEmptyDocumentV2({
    documentId: "wp1-roundtrip-fixture",
    name: "WP1 Roundtrip Test",
    floorHeightM: 3.2,
    concreteGrade: "C30/37",
  });
  const floorId = doc.graph.floors[0]!.id;
  const matId = doc.graph.materials[0]!.id;
  doc.graph.floors[0]!.name = "Zemin Kat";

  const seismic = doc.graph.analysisSettings.tabs.tbdySeismic;
  seismic.ss = knownFact(0.512, "user", "accepted");
  seismic.s1 = knownFact(0.164, "user", "accepted");
  seismic.soilClass = knownFact("ZC", "user", "accepted");
  seismic.bks = knownFact(3, "user", "accepted");
  seismic.importanceI = knownFact(1.0, "user", "accepted");
  seismic.rCoefficientX = knownFact(7, "user", "accepted");
  seismic.liveLoadParticipationN = knownFact(0.3, "user", "accepted");
  seismic.spectrumId = knownFact("DSF1", "user", "accepted");
  seismic.latitude = knownFact(39.9208, "user", "accepted");
  seismic.longitude = knownFact(32.8541, "user", "accepted");
  doc.graph.analysisSettings.tabs.foundationSoil.koKnM3 = knownFact(3000 * 9.80665, "user", "accepted");
  doc.graph.analysisSettings.tabs.foundationSoil.qtKnM2 = knownFact(45 * 9.80665, "user", "accepted");
  doc.graph.rcParameters.dialogs.coverExposure.exposureClass = knownFact("XC2", "user", "accepted");

  const slabD1: SlabEntityV2 = {
    id: "slab-d1",
    nativeId: null,
    kind: "slab",
    slabSystem: "plate",
    name: "D1",
    floorId,
    materialId: matId,
    layer: "Döşeme",
    contour: [
      { x: 0, y: 0 },
      { x: 6, y: 0 },
      { x: 6, y: 5 },
      { x: 0, y: 5 },
    ],
    boundaryElementIds: [],
    thicknessM: 0.15,
    topOffsetM: 0,
    cantileverEdges: [],
    deadFinishLoadKnM2: knownFact(1.5, "user", "accepted"),
    liveLoadKnM2: knownFact(2.0, "user", "accepted"),
    designAxisIds: [],
    openingIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  const raftRd1: RaftFoundationV2 = {
    id: "raft-rd1",
    nativeId: null,
    kind: "foundation",
    foundationKind: "raft",
    name: "RD1",
    floorId,
    materialId: matId,
    layer: "Döşeme",
    contour: [
      { x: -0.5, y: -0.5 },
      { x: 6.5, y: -0.5 },
      { x: 6.5, y: 5.5 },
      { x: -0.5, y: 5.5 },
    ],
    thicknessM: 0.55,
    ampatmanM: 0,
    meshTargetM: 0.4,
    momentAngleDeg: 0,
    subgradeReactionKoKnM3: knownFact(3000 * 9.80665, "user", "accepted"),
    bearingCapacityQtKnM2: knownFact(45 * 9.80665, "user", "accepted"),
    isBeamSupported: false,
    designAxisIds: [],
    openingIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  const wallP01: ShearWallEntityV2 = {
    id: "wall-p01",
    nativeId: null,
    kind: "shearWall",
    name: "P01",
    floorId,
    materialId: matId,
    layer: "Perde",
    start: { x: 0, y: 0 },
    end: { x: 5, y: 0 },
    thicknessM: 0.25,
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

  const doorK01 = createShearWallOpeningV2({
    id: "op-door-k01",
    name: "K01",
    floorId,
    hostId: wallP01.id,
    uOffsetM: 0.5,
    vBottomM: 0,
    widthM: 1.0,
    heightM: 2.1,
  });

  const windowPN1 = createShearWallOpeningV2({
    id: "op-win-pn1",
    name: "PN1",
    floorId,
    hostId: wallP01.id,
    uOffsetM: 2.5,
    vBottomM: 1.2,
    widthM: 1.2,
    heightM: 1.0,
  });

  const stairMrd1: StairEntityV2 = {
    id: "stair-mrd1",
    nativeId: null,
    kind: "stair",
    name: "MRD1",
    floorId,
    materialId: matId,
    layer: "Standart",
    creationMode: "stmTemplate",
    stmTemplateName: "M01",
    routePolygonM: null,
    origin: { x: 4.5, y: 3.0 },
    rotationRad: Math.PI / 6,
    slabThicknessM: 0.15,
    mainBarDiaMm: 12,
    smartConnect2323: false,
    analysisMode: "withStructure",
    areas: [],
    edgeSupports: [],
    designAxisIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  doc.graph.slabs = [slabD1];
  doc.graph.foundations = [raftRd1];
  doc.graph.shearWalls = [wallP01];
  doc.graph.openings = [doorK01, windowPN1];
  doc.graph.stairs = [stairMrd1];
  return doc;
}

describe("ide-import WP-1 round-trip reader (.ide10 & .ide11)", () => {
  for (const format of ["ide10", "ide11"] as const) {
    it(`decodes deterministic compiled .${format} raft, normal slab, DIO door/window and F9-pre stair with zero unsupported records`, () => {
      const doc = buildRoundtripFixtureDoc();
      const compiled =
        format === "ide10"
          ? compileDocumentToIde10(doc, { fixedTimestamp: FIXED_TIMESTAMP })
          : compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
      assert.equal(compiled.ok, true, JSON.stringify(compiled.diagnostics));
      assert.ok(compiled.bytes);

      const ab = toArrayBuffer(compiled.bytes);
      const parsed = parseIde10(ab, `wp1-fixture.${format}`);

      assertAccounting(parsed);
      assert.equal(parsed.coverage.unsupportedRecords, 0, JSON.stringify(parsed.coverage.unsupportedTypes));
      assert.deepEqual(parsed.coverage.unsupportedTypes, {});

      const foundations = parsed.elements.filter((e) => e.type === "slab" && e.foundation === true);
      assert.equal(foundations.length, 1);
      assert.equal(foundations[0]!.name, "RD1");
      close(foundations[0]!.top!, 0);
      close(foundations[0]!.bottom!, -0.55);
      close(foundations[0]!.thickness!, 0.55);

      const normalSlabs = parsed.elements.filter((e) => e.type === "slab" && !e.foundation);
      assert.equal(normalSlabs.length, 1);
      assert.equal(normalSlabs[0]!.name, "D1");
      close(normalSlabs[0]!.top!, 3.2);
      close(normalSlabs[0]!.bottom!, 3.05);

      const wallP01 = parsed.elements.find((e) => e.type === "wall" && e.name === "P01");
      assert.ok(wallP01);

      const wallOpenings = parsed.elements.filter((e) => e.type === "wallOpening");
      assert.equal(wallOpenings.length, 2);
      assert.equal(parsed.coverage.byType.wallOpening, 2);

      const door = wallOpenings.find((e) => e.name === "K01")!;
      assert.ok(door?.wallOpening);
      assert.equal(door.wallOpening.hostNativeId, wallP01.nativeId);
      close(door.wallOpening.sillElevationM, 0);
      close(door.wallOpening.widthM, 1.0);
      close(door.wallOpening.heightM, 2.1);
      assert.equal(door.wallOpening.alignMode, 2);
      close(door.wallOpening.centerOffsetM!, -1.5);
      close(door.wallOpening.hostThicknessM!, 0.25);
      close(door.bottom!, 0);
      close(door.top!, 2.1);

      const win = wallOpenings.find((e) => e.name === "PN1")!;
      assert.ok(win?.wallOpening);
      assert.equal(win.wallOpening.hostNativeId, wallP01.nativeId);
      close(win.wallOpening.sillElevationM, 1.2);
      close(win.wallOpening.widthM, 1.2);
      close(win.wallOpening.heightM, 1.0);
      assert.equal(win.wallOpening.alignMode, 2);
      close(win.wallOpening.centerOffsetM!, 0.6);
      close(win.wallOpening.hostThicknessM!, 0.25);
      close(win.bottom!, 1.2);
      close(win.top!, 2.2);

      const stairs = parsed.elements.filter((e) => e.type === "stair");
      assert.equal(stairs.length, 1);
      assert.equal(parsed.coverage.byType.stair, 1);
      assert.equal(stairs[0]!.name, "MRD1");
      assert.equal(stairs[0]!.planOnly, true);
      assert.equal(stairs[0]!.verticalSource, "parametric-stair-template");
      close(stairs[0]!.thickness!, 0.15);
      close(stairs[0]!.rotation, Math.PI / 6, 1e-5);
      close(stairs[0]!.bottom!, 0);
      close(stairs[0]!.top!, 3.2);
      close(stairs[0]!.height!, 3.2);
      close(stairs[0]!.points[0]!.x, 4.5);
      close(stairs[0]!.points[0]!.y, 3.0);
      assert.equal(stairs[0]!.footprint?.length, 4);
    });
  }

  for (const format of ["ide10", "ide11"] as const) {
    const k5Path = `D:/HsyncadIdeCadParite/04-kanit-ve-durum/faz9-kusursuz-kapanis/k5-v2-canli/k5-v2-strict.${format}`;
    it(`decodes real K5 artifact k5-v2-strict.${format} with complete element parity`, { skip: !existsSync(k5Path) }, () => {
      const buf = readFileSync(k5Path);
      const ab = toArrayBuffer(buf);
      const parsed = parseIde10(ab, `k5-v2-strict.${format}`);

      assertAccounting(parsed);
      assert.equal(parsed.coverage.unsupportedRecords, 0, JSON.stringify(parsed.coverage.unsupportedTypes));
      assert.deepEqual(parsed.coverage.unsupportedTypes, {});
      assert.equal(parsed.coverage.byType.wallOpening, 6);
      assert.equal(parsed.coverage.byType.stair, 3);
      assert.equal(parsed.coverage.byType.slab, 19);

      const foundations = parsed.elements.filter((e) => e.type === "slab" && e.foundation === true);
      assert.equal(foundations.length, 1);
      assert.equal(foundations[0]!.name, "RD1");
      close(foundations[0]!.top!, 0);
      close(foundations[0]!.bottom!, -0.55);
      close(foundations[0]!.thickness!, 0.55);

      const normalSlabs = parsed.elements.filter((e) => e.type === "slab" && !e.foundation);
      assert.equal(normalSlabs.length, 18);

      const wallIdsByFloor = new Map<string, Set<number>>();
      for (const el of parsed.elements) {
        if (el.type === "wall" && el.structural) {
          let set = wallIdsByFloor.get(el.floorId);
          if (!set) {
            set = new Set<number>();
            wallIdsByFloor.set(el.floorId, set);
          }
          set.add(el.nativeId);
        }
      }

      const openings = parsed.elements.filter((e) => e.type === "wallOpening");
      assert.equal(openings.length, 6);
      for (const op of openings) {
        assert.ok(op.wallOpening);
        assert.ok(op.wallOpening.hostNativeId !== null);
        assert.ok(
          wallIdsByFloor.get(op.floorId)?.has(op.wallOpening.hostNativeId),
          `Opening ${op.name} host ${op.wallOpening.hostNativeId} missing on floor ${op.floorId}`,
        );
        assert.ok(op.wallOpening.widthM > 0);
        assert.ok(op.wallOpening.heightM > 0);
        assert.equal(op.wallOpening.alignMode, 2);
      }

      const stairs = parsed.elements.filter((e) => e.type === "stair");
      assert.equal(stairs.length, 3);
      for (const st of stairs) {
        const floor = parsed.floors.find((f) => f.id === st.floorId)!;
        assert.equal(st.planOnly, true);
        assert.equal(st.verticalSource, "parametric-stair-template");
        close(st.thickness!, 0.15);
        close(st.bottom!, floor.elevation);
        close(st.top!, floor.elevation + floor.height);
        assert.equal(st.footprint?.length, 4);
      }

      const s5Columns = parsed.elements.filter((e) => e.type === "column" && e.name === "S5");
      assert.equal(s5Columns.length, 3, `K5 .${format} içinde 3 adet S5 dairesel kolon bulunmalı`);
      for (const col of s5Columns) {
        assert.ok(col.circleSection, `K5 .${format} S5 kolonu circleSection içermeli`);
        close(col.circleSection.radius * 2, 0.5, 1e-4);
      }
    });
  }

  it("fails closed when a v10 Tip-40 stair thickness is corrupted", () => {
    const doc = buildRoundtripFixtureDoc();
    const compiled = compileDocumentToIde10(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(compiled.ok, true);
    const bytes = new Uint8Array(compiled.bytes!);
    const ab = toArrayBuffer(bytes);
    const baseline = parseIde10(ab, "baseline.ide10");
    const stair = baseline.elements.find((e) => e.type === "stair")!;
    const afterColor = stair.sourceOffset + stair.name.length + 1 + 4;
    const corrupted = bytes.slice();
    new DataView(corrupted.buffer).setFloat64(afterColor + 627, Number.NaN, true);
    sealIdeCarrierHeader(corrupted, { formatVersion: 201091, encodedFlag: 0 });
    const parsed = parseIde10(corrupted.buffer, "corrupted-stair.ide10");
    assert.equal(parsed.elements.filter((e) => e.type === "stair").length, 0);
    assert.equal(parsed.coverage.unsupportedTypes["Merdiven analiz ağı çözümlenemedi"], 1);
    assertAccounting(parsed);
  });
});
