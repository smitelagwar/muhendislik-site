import type {
  FoundationEntityV2,
  HsyncadDocumentV2,
  OpeningEntityV2,
  SixDof,
  SolveFrameMemberV1,
  SolveLoadV1,
  SolveNodeV1,
  SolveRequestV1,
  SolveShellRegionV1,
} from "./types";

/**
 * Deterministik 4 Katmanlı Belge Özet Motoru
 *
 * - physicsHash : Yalnız taşıyıcı geometri, kesit, yüz kilidi, kat, malzeme, yük, mesnet, boşluk ve sismik/zemin fiziği
 * - solveHash   : physicsHash + ağ boyutu, modal/Ritz, yük güvenliği ve çözücü parametreleri
 * - designHash  : solveHash + donatı havuzu (16 sekme), betonarme parametreleri (15 diyalog), DS kilitleri ve hesap aksları
 * - documentHash: Belgenin kozmetik (ad, katman, 2B çizim) dahil varlık sırasından bağımsız tam özeti
 */

export interface DocumentHashesV2 {
  documentHash: string;
  physicsHash: string;
  solveHash: string;
  designHash: string;
}

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

const SHA256_INIT = [
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
  0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
] as const;

function rotr(x: number, n: number): number {
  return (x >>> n) | (x << (32 - n));
}

/**
 * Hem Node.js hem tarayıcıda harici bağımlılıksız çalışan senkron FIPS 180-4 SHA-256.
 * UTF-8 Türkçe karakterlerde `node:crypto` ile bit-özdeştir.
 */
export function sha256Hex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;

  const view = new DataView(padded.buffer);
  const highBits = Math.floor(bitLen / 0x100000000);
  const lowBits = bitLen >>> 0;
  view.setUint32(paddedLen - 8, highBits, false);
  view.setUint32(paddedLen - 4, lowBits, false);

  let h0: number = SHA256_INIT[0];
  let h1: number = SHA256_INIT[1];
  let h2: number = SHA256_INIT[2];
  let h3: number = SHA256_INIT[3];
  let h4: number = SHA256_INIT[4];
  let h5: number = SHA256_INIT[5];
  let h6: number = SHA256_INIT[6];
  let h7: number = SHA256_INIT[7];

  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15]!, 7) ^ rotr(w[i - 15]!, 18) ^ (w[i - 15]! >>> 3);
      const s1 = rotr(w[i - 2]!, 17) ^ rotr(w[i - 2]!, 19) ^ (w[i - 2]! >>> 10);
      w[i] = (w[i - 16]! + s0 + w[i - 7]! + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const s1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + s1 + ch + SHA256_K[i]! + w[i]!) >>> 0;
      const s0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (s0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((word) => word.toString(16).padStart(8, "0"))
    .join("");
}

function canonicalizeValue(value: unknown): unknown {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === "number") {
    return Object.is(value, -0) ? 0 : value;
  }
  if (typeof value === "boolean" || typeof value === "string") {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => canonicalizeValue(item));
  }
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    const out: Record<string, unknown> = {};
    for (const [k, v] of entries) {
      out[k] = canonicalizeValue(v);
    }
    return out;
  }
  return String(value);
}

export function canonicalJson(value: unknown): string {
  return JSON.stringify(canonicalizeValue(value));
}

function sortById<T extends { id: string }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

function extractPhysicsProjection(doc: HsyncadDocumentV2): unknown {
  const g = doc.graph;
  return {
    floors: sortById(g.floors).map((f) => ({
      id: f.id,
      index: f.index,
      elevationM: f.elevationM,
      heightM: f.heightM,
      architecturalOffsetM: f.architecturalOffsetM,
      isRigidX: f.isRigidX,
      isRigidY: f.isRigidY,
      isBasement: f.isBasement,
      isElevatorMachineRoom: f.isElevatorMachineRoom,
      liveLoadParticipationN: f.liveLoadParticipationN.value,
    })),
    materials: sortById(g.materials).map((m) => ({
      id: m.id,
      kind: m.kind,
      concreteGrade: m.concreteGrade ?? null,
      rebarGrade: m.rebarGrade ?? null,
      fckMpa: m.fckMpa.value,
      fykMpa: m.fykMpa.value,
      elasticModulusMpa: m.elasticModulusMpa.value,
      poisson: m.poisson.value,
      unitWeightKnM3: m.unitWeightKnM3.value,
      k1Factor: m.k1Factor.value,
    })),
    columns: sortById(g.columns).map((c) => ({
      id: c.id,
      floorId: c.floorId,
      materialId: c.materialId,
      sectionKind: c.sectionKind,
      position: c.position,
      bM: c.bM,
      hM: c.hM,
      diameterM: c.diameterM ?? null,
      polygonPointsM: c.polygonPointsM ?? null,
      rotationRad: c.rotationRad,
      anchorMode: c.anchorMode,
      eccentricityXM: c.eccentricityXM,
      eccentricityYM: c.eccentricityYM,
      worldLockedFaces: c.worldLockedFaces,
      baseOffsetM: c.baseOffsetM,
      topOffsetM: c.topOffsetM,
      heightOverrideM: c.heightOverrideM,
      leanXM: c.leanXM,
      leanYM: c.leanYM,
      support: c.support,
    })),
    beams: sortById(g.beams).map((b) => ({
      id: b.id,
      role: b.role,
      floorId: b.floorId,
      materialId: b.materialId,
      start: b.start,
      end: b.end,
      bM: b.bM,
      hM: b.hM,
      align: b.align,
      eccentricityM: b.eccentricityM,
      worldLockedFace: b.worldLockedFace,
      topOffsetM: b.topOffsetM,
      endTopOffsetM: b.endTopOffsetM,
      curveSagittaM: b.curveSagittaM,
      isInverted: b.isInverted,
      connections: b.connections,
      wallLoadSpec: b.wallLoadSpec,
    })),
    // BAND kirişleri FEM rijitliği 0 olduğundan yalnız kimlik+boyut olarak metrajda izlenir; rijitlik katkısı 0 sabittir.
    shearWalls: sortById(g.shearWalls).map((w) => ({
      id: w.id,
      floorId: w.floorId,
      materialId: w.materialId,
      start: w.start,
      end: w.end,
      thicknessM: w.thicknessM,
      heightOverrideM: w.heightOverrideM,
      baseOffsetM: w.baseOffsetM,
      topOffsetM: w.topOffsetM,
      align: w.align,
      eccentricityM: w.eccentricityM,
      worldLockedFace: w.worldLockedFace,
      groupCoreId: w.groupCoreId,
      isShortHeadWall: w.isShortHeadWall,
      isSubasman: w.isSubasman,
      isBasementPerimeter: w.isBasementPerimeter,
      soilWaterLoad4431: w.soilWaterLoad4431,
    })),
    partitionWalls: sortById(g.partitionWalls).map((pw) => ({
      id: pw.id,
      floorId: pw.floorId,
      start: pw.start,
      end: pw.end,
      thicknessM: pw.thicknessM,
      heightM: pw.heightM,
      unitWeightKnM2: pw.unitWeightKnM2.value,
      causeId: pw.causeId,
      overridesUpperFloorBeam10580: pw.overridesUpperFloorBeam10580,
    })),
    slabs: sortById(g.slabs).map((s) => ({
      id: s.id,
      slabSystem: s.slabSystem,
      floorId: s.floorId,
      materialId: s.materialId,
      contour: s.contour,
      boundaryElementIds: [...s.boundaryElementIds].sort(),
      thicknessM: s.thicknessM,
      topOffsetM: s.topOffsetM,
      cantileverEdges: s.cantileverEdges,
      deadFinishLoadKnM2: s.deadFinishLoadKnM2.value,
      liveLoadKnM2: s.liveLoadKnM2.value,
      openingIds: [...s.openingIds].sort(),
    })),
    foundations: sortById(g.foundations).map((f) => {
      if (f.foundationKind === "raft") {
        return {
          id: f.id,
          foundationKind: f.foundationKind,
          floorId: f.floorId,
          materialId: f.materialId,
          contour: f.contour,
          thicknessM: f.thicknessM,
          ampatmanM: f.ampatmanM,
          momentAngleDeg: f.momentAngleDeg,
          subgradeReactionKoKnM3: f.subgradeReactionKoKnM3.value,
          bearingCapacityQtKnM2: f.bearingCapacityQtKnM2.value,
          isBeamSupported: f.isBeamSupported,
          openingIds: [...f.openingIds].sort(),
        };
      }
      if (f.foundationKind === "continuous") {
        return {
          id: f.id,
          foundationKind: f.foundationKind,
          floorId: f.floorId,
          materialId: f.materialId,
          start: f.start,
          end: f.end,
          widthM: f.widthM,
          heightM: f.heightM,
          eccentricityM: f.eccentricityM,
          ampatmanLeftM: f.ampatmanLeftM,
          ampatmanRightM: f.ampatmanRightM,
        };
      }
      if (f.foundationKind === "isolated") {
        return {
          id: f.id,
          foundationKind: f.foundationKind,
          floorId: f.floorId,
          materialId: f.materialId,
          columnId: f.columnId,
          position: f.position,
          lxM: f.lxM,
          lyM: f.lyM,
          heightM: f.heightM,
          rotationRad: f.rotationRad,
        };
      }
      return {
        id: f.id,
        foundationKind: f.foundationKind,
        floorId: f.floorId,
        materialId: f.materialId,
        start: f.start,
        end: f.end,
        bM: f.bM,
        hM: f.hM,
        topOffsetM: f.topOffsetM,
      };
    }),
    stairs: sortById(g.stairs).map((st) => ({
      id: st.id,
      floorId: st.floorId,
      materialId: st.materialId,
      creationMode: st.creationMode,
      stmTemplateName: st.stmTemplateName,
      routePolygonM: st.routePolygonM,
      origin: st.origin,
      rotationRad: st.rotationRad,
      slabThicknessM: st.slabThicknessM,
      smartConnect2323: st.smartConnect2323,
      analysisMode: st.analysisMode,
      areas: st.areas.map((a) => ({
        id: a.id,
        role: a.role,
        deadFinishLoadKnM2: a.deadFinishLoadKnM2.value,
        liveLoadKnM2: a.liveLoadKnM2.value,
        riserCount: a.riserCount,
        riseM: a.riseM,
        treadM: a.treadM,
      })),
      edgeSupports: st.edgeSupports,
    })),
    openings: sortById(g.openings).map((op) => {
      if (op.ownerKind === "shearWall") {
        return {
          id: op.id,
          ownerKind: op.ownerKind,
          floorId: op.floorId,
          hostId: op.hostId,
          uOffsetM: op.uOffsetM,
          vBottomM: op.vBottomM,
          widthM: op.widthM,
          heightM: op.heightM,
          boundaryKind: op.boundaryKind,
          contourSplitMode: op.contourSplitMode,
        };
      }
      return {
        id: op.id,
        ownerKind: op.ownerKind,
        floorId: op.floorId,
        hostId: op.hostId,
        polygonM: op.polygonM,
        minEdgeClearanceM: op.minEdgeClearanceM,
        affectsPunchingPerimeter: op.affectsPunchingPerimeter,
      };
    }),
    loads: sortById(g.loads).map((l) => ({
      id: l.id,
      floorId: l.floorId,
      route: l.route,
      causeId: l.causeId,
      loadCase: l.loadCase,
      targetEntityId: l.targetEntityId,
      magnitudeSI: l.magnitudeSI.value,
      unitSI: l.unitSI,
      lineSegmentM: l.lineSegmentM ?? null,
      pointM: l.pointM ?? null,
      elevationTopM: l.elevationTopM ?? null,
    })),
    seismicAndSoil: {
      tbdySeismic: g.analysisSettings.tabs.tbdySeismic,
      foundationSoil: g.analysisSettings.tabs.foundationSoil,
      diaphragm: g.analysisSettings.tabs.diaphragm,
    },
  };
}

function extractSolveProjection(doc: HsyncadDocumentV2, physicsHash: string): unknown {
  const tabs = doc.graph.analysisSettings.tabs;
  return {
    physicsHash,
    general: tabs.general,
    loadSafety: tabs.loadSafety,
    finiteElementMesh: tabs.finiteElementMesh,
    modalRitz: tabs.modalRitz,
    soilEarthPressure: tabs.soilEarthPressure,
    pushoverPerformance: tabs.pushoverPerformance,
    raftMeshTargets: sortById(doc.graph.foundations)
      .filter((f): f is Extract<FoundationEntityV2, { foundationKind: "raft" }> => f.foundationKind === "raft")
      .map((f) => ({ id: f.id, meshTargetM: f.meshTargetM })),
  };
}

function extractDesignProjection(doc: HsyncadDocumentV2, solveHash: string): unknown {
  const g = doc.graph;
  return {
    solveHash,
    rebarPool: g.rebarPool,
    rcParameters: g.rcParameters,
    elementDefaults: g.elementDefaults,
    bandBeams: sortById(g.bandBeams).map((bb) => ({
      id: bb.id,
      bandType: bb.bandType,
      bM: bb.bM,
      hM: bb.hM,
      femStiffnessContribution: bb.femStiffnessContribution,
      rebarLockDS: bb.rebarLockDS,
    })),
    rebarLocks: {
      columns: sortById(g.columns).map((e) => ({ id: e.id, ds: e.rebarLockDS })),
      beams: sortById(g.beams).map((e) => ({ id: e.id, ds: e.rebarLockDS })),
      shearWalls: sortById(g.shearWalls).map((e) => ({ id: e.id, ds: e.rebarLockDS })),
      slabs: sortById(g.slabs).map((e) => ({ id: e.id, ds: e.rebarLockDS })),
      foundations: sortById(g.foundations).map((e) => ({ id: e.id, ds: e.rebarLockDS })),
      stairs: sortById(g.stairs).map((e) => ({ id: e.id, mainBarDiaMm: e.mainBarDiaMm, ds: e.rebarLockDS })),
    },
    openingRebars: sortById(g.openings).map((op) => ({ id: op.id, rebar: op.openingRebar })),
    designAxes: sortById(g.designAxes),
  };
}

function extractFullDocumentProjection(doc: HsyncadDocumentV2): unknown {
  const g = doc.graph;
  return {
    schemaVersion: doc.schemaVersion,
    documentId: doc.documentId,
    name: doc.name,
    appliedProfileIds: [...doc.appliedProfileIds].sort(),
    provenance: doc.provenance,
    nativeEnvelope: doc.nativeEnvelope,
    drafting: sortById(doc.drafting),
    graph: {
      units: g.units,
      floors: sortById(g.floors),
      materials: sortById(g.materials),
      axes: sortById(g.axes),
      columns: sortById(g.columns),
      beams: sortById(g.beams),
      bandBeams: sortById(g.bandBeams),
      shearWalls: sortById(g.shearWalls),
      partitionWalls: sortById(g.partitionWalls),
      slabs: sortById(g.slabs),
      foundations: sortById(g.foundations),
      stairs: sortById(g.stairs),
      openings: sortById(g.openings),
      designAxes: sortById(g.designAxes),
      loads: sortById(g.loads),
      elementDefaults: g.elementDefaults,
      rebarPool: g.rebarPool,
      rcParameters: g.rcParameters,
      analysisSettings: g.analysisSettings,
      conflicts: sortById(g.conflicts),
    },
  };
}

export function computeDocumentHashes(doc: HsyncadDocumentV2): DocumentHashesV2 {
  const physicsHash = sha256Hex(canonicalJson(extractPhysicsProjection(doc)));
  const solveHash = sha256Hex(canonicalJson(extractSolveProjection(doc, physicsHash)));
  const designHash = sha256Hex(canonicalJson(extractDesignProjection(doc, solveHash)));
  const documentHash = sha256Hex(canonicalJson(extractFullDocumentProjection(doc)));

  return {
    documentHash,
    physicsHash,
    solveHash,
    designHash,
  };
}

const FREE_DOF: SixDof<boolean> = [false, false, false, false, false, false];

/**
 * StructuralGraphV2 üzerinden gelecekteki WASM FEM çözücüsü ve hızlı 3B ön analiz için
 * deterministik SolveRequestV1 zarfı üretir.
 * - BAND kirişleri asla FEM çubuğu olarak eklenmez (rijitlik 0).
 * - Perde boşlukları sınır çentiği (v=0) ve iç halka (v>0) olarak kesin ayrılır.
 * - Çözülmemiş engelleyici çelişki varsa `blockedByConflicts = true` döner.
 */
export function buildSolveRequestV1(doc: HsyncadDocumentV2): SolveRequestV1 {
  const hashes = computeDocumentHashes(doc);
  const g = doc.graph;
  const floorById = new Map(g.floors.map((f) => [f.id, f]));

  const nodes: SolveNodeV1[] = [];
  const nodeIndex = new Map<string, SolveNodeV1>();
  const ensureNode = (
    id: string,
    xM: number,
    yM: number,
    zM: number,
    restrained: SixDof<boolean> = FREE_DOF,
    stiffness: SixDof<number | null> | null = null,
  ): string => {
    if (!nodeIndex.has(id)) {
      const node: SolveNodeV1 = { id, xM, yM, zM, restrained: [...restrained] as SixDof<boolean>, stiffness };
      nodeIndex.set(id, node);
      nodes.push(node);
    }
    return id;
  };

  const frameMembers: SolveFrameMemberV1[] = [];

  for (const col of sortById(g.columns)) {
    const floor = floorById.get(col.floorId);
    const zBot = (floor?.elevationM ?? 0) + col.baseOffsetM;
    const zTop = zBot + (col.heightOverrideM ?? floor?.heightM ?? 3.0) + col.topOffsetM;
    const startNodeId = ensureNode(
      `n-${col.id}-bot`,
      col.position.x,
      col.position.y,
      zBot,
      col.support.restrained,
      col.support.stiffness,
    );
    const endNodeId = ensureNode(
      `n-${col.id}-top`,
      col.position.x + col.leanXM,
      col.position.y + col.leanYM,
      zTop,
    );
    frameMembers.push({
      entityId: col.id,
      kind: "column",
      floorId: col.floorId,
      materialId: col.materialId,
      startNodeId,
      endNodeId,
      bM: col.bM,
      hM: col.hM,
      eccentricityM: { x: col.eccentricityXM, y: col.eccentricityYM, z: 0 },
      localAxisRad: col.rotationRad,
    });
  }

  for (const beam of sortById(g.beams)) {
    const floor = floorById.get(beam.floorId);
    const zTop = (floor?.elevationM ?? 0) + (floor?.heightM ?? 3.0);
    const dx = beam.end.x - beam.start.x;
    const dy = beam.end.y - beam.start.y;
    const angle = Math.atan2(dy, dx);
    const startNodeId = ensureNode(`n-${beam.id}-i`, beam.start.x, beam.start.y, zTop + beam.topOffsetM);
    const endNodeId = ensureNode(`n-${beam.id}-j`, beam.end.x, beam.end.y, zTop + beam.endTopOffsetM);
    frameMembers.push({
      entityId: beam.id,
      kind: "beam",
      floorId: beam.floorId,
      materialId: beam.materialId,
      startNodeId,
      endNodeId,
      bM: beam.bM,
      hM: beam.hM,
      eccentricityM: { x: 0, y: beam.eccentricityM, z: beam.isInverted ? beam.hM / 2 : -beam.hM / 2 },
      localAxisRad: angle,
    });
  }

  for (const fnd of sortById(g.foundations)) {
    if (fnd.foundationKind === "continuous" || fnd.foundationKind === "tieBeam") {
      const floor = floorById.get(fnd.floorId);
      const z = floor?.elevationM ?? 0;
      const startNodeId = ensureNode(`n-${fnd.id}-i`, fnd.start.x, fnd.start.y, z);
      const endNodeId = ensureNode(`n-${fnd.id}-j`, fnd.end.x, fnd.end.y, z);
      frameMembers.push({
        entityId: fnd.id,
        kind: fnd.foundationKind === "continuous" ? "continuousFoundation" : "tieBeam",
        floorId: fnd.floorId,
        materialId: fnd.materialId,
        startNodeId,
        endNodeId,
        bM: fnd.foundationKind === "continuous" ? fnd.widthM : fnd.bM,
        hM: fnd.foundationKind === "continuous" ? fnd.heightM : fnd.hM,
        eccentricityM: {
          x: 0,
          y: fnd.foundationKind === "continuous" ? fnd.eccentricityM : 0,
          z: fnd.foundationKind === "tieBeam" ? fnd.topOffsetM : 0,
        },
        localAxisRad: Math.atan2(fnd.end.y - fnd.start.y, fnd.end.x - fnd.start.x),
      });
    }
  }

  const openingsByHost = new Map<string, OpeningEntityV2[]>();
  for (const op of sortById(g.openings)) {
    const list = openingsByHost.get(op.hostId) ?? [];
    list.push(op);
    openingsByHost.set(op.hostId, list);
  }

  const meshTabs = g.analysisSettings.tabs.finiteElementMesh;
  const shellRegions: SolveShellRegionV1[] = [];

  for (const wall of sortById(g.shearWalls)) {
    const ops = openingsByHost.get(wall.id) ?? [];
    const boundaryNotchOpeningIds = ops
      .filter((o) => o.ownerKind === "shearWall" && o.boundaryKind === "bottomNotch_v0")
      .map((o) => o.id);
    const interiorHoleOpeningIds = ops
      .filter((o) => o.ownerKind === "shearWall" && o.boundaryKind === "interiorHole_vPos")
      .map((o) => o.id);
    shellRegions.push({
      entityId: wall.id,
      kind: "shearWall",
      floorId: wall.floorId,
      materialId: wall.materialId,
      thicknessM: wall.thicknessM,
      meshSizeM: meshTabs.wallMeshSizeM.value ?? 0.4,
      openingIds: ops.map((o) => o.id),
      boundaryNotchOpeningIds,
      interiorHoleOpeningIds,
    });
  }

  for (const slab of sortById(g.slabs)) {
    const ops = openingsByHost.get(slab.id) ?? [];
    shellRegions.push({
      entityId: slab.id,
      kind: "slab",
      floorId: slab.floorId,
      materialId: slab.materialId,
      thicknessM: slab.thicknessM,
      meshSizeM: meshTabs.slabMeshSizeM.value ?? 0.4,
      openingIds: ops.map((o) => o.id),
      boundaryNotchOpeningIds: [],
      interiorHoleOpeningIds: ops.map((o) => o.id),
    });
  }

  for (const fnd of sortById(g.foundations)) {
    if (fnd.foundationKind === "raft") {
      const ops = openingsByHost.get(fnd.id) ?? [];
      shellRegions.push({
        entityId: fnd.id,
        kind: "raft",
        floorId: fnd.floorId,
        materialId: fnd.materialId,
        thicknessM: fnd.thicknessM,
        meshSizeM: fnd.meshTargetM || meshTabs.raftMeshSizeM.value || 0.5,
        openingIds: ops.map((o) => o.id),
        boundaryNotchOpeningIds: [],
        interiorHoleOpeningIds: ops.map((o) => o.id),
      });
    }
  }

  for (const stair of sortById(g.stairs)) {
    shellRegions.push({
      entityId: stair.id,
      kind: "stair",
      floorId: stair.floorId,
      materialId: stair.materialId,
      thicknessM: stair.slabThicknessM,
      meshSizeM: meshTabs.stairMeshSizeM.value ?? 0.25,
      openingIds: [],
      boundaryNotchOpeningIds: [],
      interiorHoleOpeningIds: [],
    });
  }

  const loads: SolveLoadV1[] = sortById(g.loads).map((l) => ({
    loadId: l.id,
    causeId: l.causeId,
    route: l.route,
    loadCase: l.loadCase,
    targetEntityId: l.targetEntityId,
    magnitudeSI: l.magnitudeSI.value,
    unitSI: l.unitSI,
  }));

  const blockingReasons = g.conflicts
    .filter((c) => c.severity === "blocking" && !c.resolved)
    .map((c) => `${c.fieldPath}: ${c.note}`);

  return {
    schemaVersion: 1,
    documentId: doc.documentId,
    revision: doc.revision,
    physicsHash: hashes.physicsHash,
    solveHash: hashes.solveHash,
    designHash: hashes.designHash,
    units: "SI_m_kN_s_rad",
    blockedByConflicts: blockingReasons.length > 0,
    blockingReasons,
    floors: sortById(g.floors).map((f) => ({
      id: f.id,
      elevationM: f.elevationM,
      heightM: f.heightM,
      isRigidX: f.isRigidX,
      isRigidY: f.isRigidY,
    })),
    materials: sortById(g.materials).map((m) => ({
      id: m.id,
      kind: m.kind,
      eMpa: m.elasticModulusMpa.value,
      poisson: m.poisson.value,
      unitWeightKnM3: m.unitWeightKnM3.value,
    })),
    nodes,
    frameMembers,
    shellRegions,
    nonStructuralBandIds: sortById(g.bandBeams).map((bb) => bb.id),
    loads,
  };
}
