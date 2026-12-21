/**
 * Ortak Çift Hedefli Derleme Hattı (`compile-shared.ts`).
 *
 * `compileDocumentToIde10` (`201091`) ve `compileDocumentToIde11` (`211280`/`211220`)
 * tarafından paylaşılır.
 * - Dış donör kullanmadan gömülü sanitize omurgayı yükler.
 * - `201091` omurga gövdesine `201094` gibi uyumsuz sürüm damgası basılmasını engeller.
 * - Gerçek ideCAD konteyner ve sayaçlarını yazar:
 *   - `[u32 13]["STATIK PROJE\0"]` ofsetinden `+23` (`activeFloorIdx`),
 *     `+27` (`floorCount`), `+2791` (`nextNativeId`).
 *   - Ek katlar yukarıdan aşağıya sırayla (`floors[N-1..1]`) mevcut taban katın
 *     tam önüne (`rel=0`) gerçek kat bloğu (`4.458 B` v11 / `6.590 B` v10 klonu) olarak eklenir.
 *   - Her katın kendi eleman dizisi kat-içi `layerEndSig + 17` (`[u32 elemCount][records]`)
 *     alanına yazılır. Uydurma `"FLRF"` bloğu ve `btz - 5` çapası KESİNLİKLE yoktur.
 */

import type { HorizontalOpeningEntityV2, HsyncadDocumentV2 } from "../document-v2";
import { sealIdeCarrierHeader, validateIdeCarrier } from "../ide-import/ide-binary-codec";
import {
  loadSanitizedBackbone,
  sha256BytesHex,
  type CompileTargetFormat,
} from "./backbone-loader";
import {
  evaluateCompileObligations,
  type CompileDiagnostic,
} from "./obligation-guard";
import {
  RelocationEngine,
  applyRelocatedSplices,
  type BinarySplice,
} from "./relocation-engine";
import {
  buildSemanticExportIR,
  deriveRaftEdgeDescriptors,
  type SemanticExportIR,
} from "./semantic-ir";
import { buildSymbolTable, type SymbolTable } from "./symbol-linker";
import { buildAxis6Record } from "./writers/axis-6-writer";
import { buildBand128Record } from "./writers/band-128-writer";
import { buildBeam5Record } from "./writers/beam-5-15-writer";
import { buildColumn4Record } from "./writers/column-4-writer";
import {
  concatUint8Arrays,
  type BoundingBox2D,
} from "./writers/common-record";
import { buildContinuousFooting12Record } from "./writers/continuous-footing-12-writer";
import {
  buildAdditionalFloorBlock,
  locateBackboneFloorAnchor,
  patchFirstFloorInBackbone,
} from "./writers/floors-writer";
import { buildLinearLoad36Record } from "./writers/linear-load-36-writer";
import { buildPadFooting28Record } from "./writers/pad-footing-28-writer";
import {
  patchElevatorMachineRoomOrdinal,
  patchPrebodyProjectAndCounters,
  resolveElevatorMachineRoomOrdinal,
  resolveFloorRigidityOrdinals,
  resolveSharedFloorHyk,
} from "./writers/prebody-writer";
import { patchR1PrimaryConcreteMaterial } from "./writers/r1-material-writer";
import { patchR3PreFloorAndSpectrum } from "./writers/r3-seismic-writer";
import {
  patchV11RebarPool16Tabs,
  resolveBeamRebarFromPool,
  resolveColumnRebarFromPool,
} from "./writers/r4-rebar-writer";
import {
  buildRaftSystemRecords,
  resolveRaftKoMultiplier,
  type RaftEdgeSegment,
} from "./writers/raft-foundation-writer";
import { buildSlab43Record } from "./writers/slab-43-writer";
import { buildSlabHole13Record } from "./writers/slab-hole-13-writer";
import { buildStair40Record } from "./writers/stair-40-writer";
import { buildTieBeam15Record } from "./writers/tie-beam-15-writer";
import { buildWall17Record } from "./writers/wall-17-writer";
import { buildWallOpeningDioRecord } from "./writers/wall-opening-dio-writer";

export interface CompileOptions {
  /** Varsayılan `true`: doğrulanmamış/kayıplı alan varsa derlemeyi bloklar (`KARAR-D03`). */
  strictLossless?: boolean;
  /** Deterministik üretim (O10) için sabit zaman damgası / tohum. */
  fixedTimestamp?: number;
  /** İsteğe bağlı hedef taşıyıcı sürümü (`ide10`: yalnız `201091`; `ide11`: `211280` | `211220`). */
  targetVersion?: 201091 | 201094 | 211220 | 211280;
  /** Geriye dönük seçenek; eleman kayıtları zaten gerçek boş alt-akışlar (rawLen=4) içerir. */
  includeEmptyF9Slots?: boolean;
  /** Testler için özel gramer nesnesi enjeksiyonu. */
  grammarOverride?: Record<string, unknown>;
}

export interface CompileCoverageReport {
  floorsCompiled: number;
  materialsCompiled: number;
  axesCompiled: number;
  columnsCompiled: number;
  beamsCompiled: number;
  shearWallsCompiled: number;
  wallOpeningsCompiled: number;
  slabsCompiled: number;
  slabHolesCompiled: number;
  bandBeamsCompiled: number;
  linearLoads10030Compiled: number;
  raftFoundationsCompiled: number;
  raftEdgesCompiled: number;
  raftHolesCompiled: number;
  continuousFootingsCompiled: number;
  padFootingsCompiled: number;
  tieBeamsCompiled: number;
  stairsCompiled: number;
  omittedElements: string[];
  grammarVersion: string;
  grammarAssumptionsTracked: number;
}

export interface CompileResult {
  ok: boolean;
  format: CompileTargetFormat;
  formatVersion: number;
  bytes: Uint8Array | null;
  sha256: string | null;
  diagnostics: CompileDiagnostic[];
  symbolTable: SymbolTable;
  coverageReport: CompileCoverageReport;
}

const DEFAULT_DETERMINISTIC_TIMESTAMP = 1765654306;

function computeModelBounds(ir: SemanticExportIR): BoundingBox2D {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const push = (x: number, y: number): void => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };

  for (const ax of ir.axes) {
    push(ax.extendedStart.x, ax.extendedStart.y);
    push(ax.extendedEnd.x, ax.extendedEnd.y);
  }
  for (const col of ir.columns) {
    for (const pt of col.footprintPoints) push(pt.x, pt.y);
  }
  for (const beam of ir.beams) {
    push(beam.start.x, beam.start.y);
    push(beam.end.x, beam.end.y);
  }
  for (const wall of ir.shearWalls) {
    push(wall.start.x, wall.start.y);
    push(wall.end.x, wall.end.y);
  }
  for (const slab of ir.slabs) {
    for (const pt of slab.contour) push(pt.x, pt.y);
  }
  for (const op of ir.openings) {
    if (op.ownerKind === "slab" || op.ownerKind === "raft") {
      for (const pt of op.polygonM) push(pt.x, pt.y);
    }
  }
  for (const band of ir.bandBeams) {
    push(band.start.x, band.start.y);
    push(band.end.x, band.end.y);
  }
  for (const ll of ir.linearLoads10030) {
    push(ll.start.x, ll.start.y);
    push(ll.end.x, ll.end.y);
  }
  for (const fnd of ir.foundations) {
    if (fnd.foundationKind === "raft") {
      for (const pt of fnd.contour) push(pt.x, pt.y);
    } else if (fnd.foundationKind === "continuous" || fnd.foundationKind === "tieBeam") {
      push(fnd.start.x, fnd.start.y);
      push(fnd.end.x, fnd.end.y);
    } else if (fnd.foundationKind === "isolated") {
      push(fnd.position.x - fnd.lxM * 0.5, fnd.position.y - fnd.lyM * 0.5);
      push(fnd.position.x + fnd.lxM * 0.5, fnd.position.y + fnd.lyM * 0.5);
    }
  }
  for (const stair of ir.stairs) {
    push(stair.origin.x - 2, stair.origin.y - 1);
    push(stair.origin.x + 2, stair.origin.y + 4);
  }

  if (!Number.isFinite(minX)) {
    return { minX: -10, minY: -10, maxX: 20, maxY: 20 };
  }
  return { minX, minY, maxX, maxY };
}

function validateTargetVersionCompatibility(
  targetFormat: CompileTargetFormat,
  formatVersion: number,
): string | null {
  if (targetFormat === "ide10" && formatVersion !== 201091) {
    return `Gömülü .ide10 omurgası 201091 şemasındadır; başlığa uyumsuz ${formatVersion} sürüm damgası basılamaz (yalnız 201091 desteklenir).`;
  }
  if (targetFormat === "ide11" && formatVersion !== 211280 && formatVersion !== 211220) {
    return `Gömülü .ide11 omurgası için geçersiz sürüm: ${formatVersion} (yalnız 211280 veya 211220 desteklenir).`;
  }
  return null;
}

export function compileDocumentToTarget(
  doc: HsyncadDocumentV2,
  targetFormat: CompileTargetFormat,
  options: CompileOptions = {},
): CompileResult {
  const encoded = targetFormat === "ide11";
  const v11Schema = targetFormat === "ide11";
  const defaultVersion = targetFormat === "ide10" ? 201091 : 211280;
  const formatVersion = options.targetVersion ?? defaultVersion;
  const deterministicSeed = (options.fixedTimestamp ?? DEFAULT_DETERMINISTIC_TIMESTAMP) >>> 0;

  // 1. Gömülü sanitize omurgayı yükle (dış donör = 0)
  const backbone = loadSanitizedBackbone(targetFormat);

  // 2. Sürümden bağımsız Anlamsal IR ve Sembol Tablosu
  const ir = buildSemanticExportIR(doc);
  const symbolTable = buildSymbolTable(ir, backbone);

  // 3. KARAR-D03 / O2 Gramer & Açık Kayıp Kapısı + Sürüm-Şema Koruma Kapısı
  const guard = evaluateCompileObligations(ir, targetFormat, {
    strictLossless: options.strictLossless ?? true,
    ...(options.grammarOverride ? { grammarOverride: options.grammarOverride } : {}),
  });

  const versionMismatchMsg = validateTargetVersionCompatibility(targetFormat, formatVersion);
  const diagnostics: CompileDiagnostic[] = [...guard.diagnostics];
  if (versionMismatchMsg) {
    diagnostics.push({
      severity: "error",
      code: "VERSION_SCHEMA_MISMATCH",
      elementId: null,
      fieldPath: "header.formatVersion",
      targetFormat,
      reason: versionMismatchMsg,
      suggestion: targetFormat === "ide10" ? "targetVersion olarak 201091 kullanın." : "targetVersion olarak 211280 veya 211220 kullanın.",
    });
  }

  const wallOpeningsCount = ir.openings.filter((o) => o.ownerKind === "shearWall").length;
  const slabHolesCount = ir.openings.filter((o) => o.ownerKind === "slab").length;
  const linearLoads10030Count = ir.linearLoads10030.length;
  const raftFoundations = ir.foundations.filter((f) => f.foundationKind === "raft");
  const raftEdgesCount = raftFoundations.reduce((sum, f) => sum + deriveRaftEdgeDescriptors(f).length, 0);
  const raftHolesCount = ir.openings.filter((o) => o.ownerKind === "raft").length;
  const continuousFootingsCount = ir.foundations.filter((f) => f.foundationKind === "continuous").length;
  const padFootingsCount =
    targetFormat === "ide11"
      ? ir.foundations.filter((f) => f.foundationKind === "isolated").length
      : 0;
  const tieBeamsCount =
    targetFormat === "ide11"
      ? ir.foundations.filter((f) => f.foundationKind === "tieBeam").length
      : 0;
  const stairsCount = ir.stairs.length;

  const coverageReport: CompileCoverageReport = {
    floorsCompiled: ir.floors.length,
    materialsCompiled: ir.materials.length,
    axesCompiled: ir.axes.filter((a) => a.geometryKind === "line").length,
    columnsCompiled: ir.columns.length,
    beamsCompiled: ir.beams.filter((b) => Math.abs(b.curveSagittaM) <= 1e-6).length,
    shearWallsCompiled: ir.shearWalls.length,
    wallOpeningsCompiled: wallOpeningsCount,
    slabsCompiled: ir.slabs.length,
    slabHolesCompiled: slabHolesCount,
    bandBeamsCompiled: ir.bandBeams.length,
    linearLoads10030Compiled: linearLoads10030Count,
    raftFoundationsCompiled: raftFoundations.length,
    raftEdgesCompiled: raftEdgesCount,
    raftHolesCompiled: raftHolesCount,
    continuousFootingsCompiled: continuousFootingsCount,
    padFootingsCompiled: padFootingsCount,
    tieBeamsCompiled: tieBeamsCount,
    stairsCompiled: stairsCount,
    omittedElements: guard.omittedElements,
    grammarVersion: guard.grammarVersion,
    grammarAssumptionsTracked: guard.grammarAssumptions.length,
  };

  if (guard.blocked || versionMismatchMsg !== null) {
    return {
      ok: false,
      format: targetFormat,
      formatVersion,
      bytes: null,
      sha256: null,
      diagnostics,
      symbolTable,
      coverageReport,
    };
  }

  // 4. Omurga üzerinde kopya çalışma tamponu oluştur
  const work = new Uint8Array(backbone);
  const carrier = validateIdeCarrier(work);
  const splices: BinarySplice[] = [];
  const relocationEngine = new RelocationEngine();

  const floorAnchor = locateBackboneFloorAnchor(work, v11Schema);
  relocationEngine.defineSymbol("baseFloor", floorAnchor.nameLenOffset);
  relocationEngine.defineSymbol("baseFloorElemCount", floorAnchor.elemCountOffset);

  // v10 ek kat klonu için taban katın değiştirilmemiş ham kopyasını al (`6.590 B`)
  const rawBaseFloorV10 = !v11Schema
    ? new Uint8Array(work.subarray(floorAnchor.nameLenOffset, floorAnchor.baseFloorBlockEndOffset))
    : null;

  // 4a. prebody: proje adı ikizi, v11 sürüm geçmişi ve gerçek kat/ID sayaçları
  const prebodyRes = patchPrebodyProjectAndCounters(
    work,
    carrier,
    ir.projectName,
    ir.floors.length,
    floorAnchor.nameLenOffset,
    symbolTable,
    v11Schema,
    formatVersion,
  );
  splices.push(...prebodyRes.splices);

  // 4b. R3 ön-kat (ko, qt, exposure, n, R, rRatio, I, rijit bodrum X/Y) ve kuyruk (RSF1/DSF1 + G1) güncellemesi
  const sharedFloorHykN = resolveSharedFloorHyk(ir.floors);
  const rigidFloors = resolveFloorRigidityOrdinals(ir.floors);
  const r3Splices = patchR3PreFloorAndSpectrum(
    work,
    floorAnchor.nameLenOffset,
    ir.projectSeismic,
    encoded,
    sharedFloorHykN,
    rigidFloors,
  );
  splices.push(...r3Splices);

  // 4b-2. Faz 9: Asansör/makine dairesi proje-geneli i32 ordinal güncellemesi (v11 & v10)
  const elevatorOrdinal = resolveElevatorMachineRoomOrdinal(ir.floors);
  patchElevatorMachineRoomOrdinal(work, floorAnchor.nameLenOffset, elevatorOrdinal);

  // 4b-3. Faz 9: v11 16-sekme R4 donatı çap havuzu (58 değişken uzunluklu RebarColumnList)
  if (encoded) {
    const r4PoolSplices = patchV11RebarPool16Tabs(work, floorAnchor.nameLenOffset, ir.rebarPool);
    splices.push(...r4PoolSplices);
  }

  // 4c. Kat bazlı gerçek eleman kayıtları üreticisi (Tip-6 aks, Tip-4 kolon, Tip-5 kiriş + R4 donatı havuzu)
  const primaryConcrete = ir.materials.find((m) => m.kind === "concrete");
  const primarySteel = ir.materials.find((m) => m.kind === "steel");
  const defaultConcreteName = primaryConcrete?.name ?? "C25/30";
  const modelBounds = computeModelBounds(ir);
  const resolvedBeamRebar = resolveBeamRebarFromPool(ir.rebarPool.beam);
  const resolvedColumnRebar = resolveColumnRebarFromPool(ir.rebarPool.column);

  const buildFloorElementsPayload = (
    floorId: string,
  ): { count: number; bytes: Uint8Array } => {
    const chunks: Uint8Array[] = [];

    for (const axis of ir.axes) {
      if (axis.floorId !== floorId || axis.geometryKind !== "line") continue;
      const sym = symbolTable.elementsById.get(axis.id);
      if (!sym) continue;
      chunks.push(buildAxis6Record(axis, sym, encoded, deterministicSeed));
    }

    for (const col of ir.columns) {
      if (col.floorId !== floorId) continue;
      const sym = symbolTable.elementsById.get(col.id);
      if (!sym) continue;
      const matName = symbolTable.materialsById.get(col.materialId)?.name ?? defaultConcreteName;
      chunks.push(
        buildColumn4Record(
          col,
          sym,
          matName,
          encoded,
          formatVersion,
          deterministicSeed,
          resolvedColumnRebar,
        ),
      );
    }

    for (const beam of ir.beams) {
      if (beam.floorId !== floorId || Math.abs(beam.curveSagittaM) > 1e-6) continue;
      const sym = symbolTable.elementsById.get(beam.id);
      if (!sym) continue;
      const matName = symbolTable.materialsById.get(beam.materialId)?.name ?? defaultConcreteName;
      chunks.push(
        buildBeam5Record(
          beam,
          sym,
          symbolTable,
          matName,
          encoded,
          formatVersion,
          deterministicSeed,
          resolvedBeamRebar,
        ),
      );
    }

    for (const wall of ir.shearWalls) {
      if (wall.floorId !== floorId) continue;
      const wallSym = symbolTable.elementsById.get(wall.id);
      if (!wallSym) continue;

      // Çift yönlü sahip bağı: hem v11 hem v10 (Faz 9) Tip-18 boşlukların nativeId'leri perde refList'ine yazılır.
      const hostedOpenings = ir.openings.filter(
        (op): op is Extract<typeof op, { ownerKind: "shearWall" }> =>
          op.ownerKind === "shearWall" &&
          op.hostId === wall.id &&
          op.floorId === floorId,
      );

      const childDioNativeIds: number[] = [];
      for (const op of hostedOpenings) {
        const opSym = symbolTable.elementsById.get(op.id);
        if (opSym) childDioNativeIds.push(opSym.nativeId);
      }

      const hostFloorHeightM = ir.floors.find((f) => f.id === floorId)?.heightM;
      chunks.push(
        buildWall17Record(
          wall,
          wallSym,
          childDioNativeIds,
          encoded,
          formatVersion,
          deterministicSeed,
          hostFloorHeightM,
        ),
      );

      for (const op of hostedOpenings) {
        const opSym = symbolTable.elementsById.get(op.id);
        if (!opSym) continue;
        chunks.push(
          buildWallOpeningDioRecord(
            op,
            wall,
            opSym,
            wallSym.nativeId,
            encoded,
            deterministicSeed,
          ),
        );
      }
    }

    // Faz 4: Tip-43 Döşeme + çift yönlü Tip-13 Döşeme Boşluğu
    const concreteGammaTfM3 = primaryConcrete?.unitWeightTfM3 ?? 2.5;
    for (const slab of ir.slabs) {
      if (slab.floorId !== floorId) continue;
      const slabSym = symbolTable.elementsById.get(slab.id);
      if (!slabSym) continue;

      const hostedHoles = ir.openings.filter(
        (op): op is HorizontalOpeningEntityV2 =>
          op.ownerKind === "slab" && op.hostId === slab.id && op.floorId === floorId,
      );
      const childHoleNativeIds: number[] = [];
      for (const hole of hostedHoles) {
        const hSym = symbolTable.elementsById.get(hole.id);
        if (hSym) childHoleNativeIds.push(hSym.nativeId);
      }

      const boundaryNativeIds: number[] = [];
      for (const bId of slab.boundaryElementIds) {
        const bSym = symbolTable.elementsById.get(bId);
        if (bSym && bSym.floorId === floorId) boundaryNativeIds.push(bSym.nativeId);
      }

      const slabDesignAxes = ir.designAxes.filter(
        (ax) => ax.ownerKind === "slab" && ax.hostId === slab.id && ax.floorId === floorId,
      );

      chunks.push(
        buildSlab43Record(slab, slabSym, encoded, formatVersion, deterministicSeed, {
          concreteGammaTfM3,
          childHoleNativeIds,
          boundaryNativeIds,
          designAxes: slabDesignAxes,
        }),
      );

      for (const hole of hostedHoles) {
        const hSym = symbolTable.elementsById.get(hole.id);
        if (!hSym) continue;
        chunks.push(
          buildSlabHole13Record(hole, hSym, slabSym.nativeId, encoded, deterministicSeed),
        );
      }
    }

    // Faz 4: BAND Bant Kiriş (prim=128, layer=69, Δ=0 FEM)
    for (const band of ir.bandBeams) {
      if (band.floorId !== floorId) continue;
      const bandSym = symbolTable.elementsById.get(band.id);
      if (!bandSym) continue;
      chunks.push(buildBand128Record(band, bandSym, encoded, deterministicSeed));
    }

    // Faz 4/9: 10030 Çizgisel Döşeme Yükü (prim=36, layer=1, v11 + v10 201091 kanıtlı!)
    for (const ll of ir.linearLoads10030) {
      if (ll.floorId !== floorId) continue;
      const llSym = symbolTable.elementsById.get(ll.id);
      if (!llSym) continue;
      chunks.push(buildLinearLoad36Record(ll, llSym, encoded, deterministicSeed));
    }

    // Faz 5/9: Temeller (Radye+Kenarlar+Tip-13 Boşluk + Sürekli Temel: v11+v10; Tekil/Bağ: YALNIZ v11!)
    const columnById = new Map(ir.columns.map((c) => [c.id, c]));
    for (const fnd of ir.foundations) {
      if (fnd.floorId !== floorId) continue;
      const fndSym = symbolTable.elementsById.get(fnd.id);
      if (!fndSym) continue;

      if (fnd.foundationKind === "raft") {
        const edgeDescs = deriveRaftEdgeDescriptors(fnd);
        const edgeSegments: RaftEdgeSegment[] = [];
        for (const ed of edgeDescs) {
          const edgeSym = symbolTable.elementsById.get(ed.id);
          if (!edgeSym) continue;
          edgeSegments.push({
            start: ed.start,
            end: ed.end,
            edgeName: ed.name,
            symbol: edgeSym,
          });
        }
        const hostedRaftHoles = ir.openings
          .filter(
            (op): op is HorizontalOpeningEntityV2 =>
              op.ownerKind === "raft" && op.hostId === fnd.id && op.floorId === floorId,
          )
          .map((opening) => {
            const hSym = symbolTable.elementsById.get(opening.id);
            return hSym ? { opening, symbol: hSym } : null;
          })
          .filter((x): x is { opening: HorizontalOpeningEntityV2; symbol: NonNullable<ReturnType<typeof symbolTable.elementsById.get>> } => x !== null);

        const raftDesignAxes = ir.designAxes.filter(
          (ax) => ax.ownerKind === "raft" && ax.hostId === fnd.id && ax.floorId === floorId,
        );
        const koMultiplier = resolveRaftKoMultiplier(fnd, ir.projectSeismic.koTfM3);
        const raftChunks = buildRaftSystemRecords(
          fnd,
          fndSym,
          edgeSegments,
          hostedRaftHoles,
          encoded,
          formatVersion,
          deterministicSeed,
          {
            concreteGammaTfM3,
            koMultiplier,
            designAxes: raftDesignAxes,
          },
        );
        chunks.push(...raftChunks);
      } else if (fnd.foundationKind === "continuous") {
        chunks.push(
          buildContinuousFooting12Record(fnd, fndSym, encoded, formatVersion, deterministicSeed),
        );
      } else if (fnd.foundationKind === "isolated" && encoded) {
        const hostCol = fnd.columnId !== null ? columnById.get(fnd.columnId) : undefined;
        const hostColSym = hostCol ? symbolTable.elementsById.get(hostCol.id) : undefined;
        if (!hostCol || !hostColSym) continue;
        chunks.push(
          buildPadFooting28Record(
            fnd,
            fndSym,
            hostColSym.nativeId,
            true,
            formatVersion,
            deterministicSeed,
            {
              hostColumnBM: hostCol.bM,
              hostColumnHM: hostCol.hM,
            },
          ),
        );
      } else if (fnd.foundationKind === "tieBeam" && encoded) {
        chunks.push(
          buildTieBeam15Record(fnd, fndSym, true, formatVersion, deterministicSeed),
        );
      }
    }

    // Faz 5/9: Tip-40 Merdiven (prim=40, layer=1, v11 + v10 201091 kanıtlı!)
    const stairFloorHeightM = ir.floors.find((f) => f.id === floorId)?.heightM;
    for (const stair of ir.stairs) {
      if (stair.floorId !== floorId) continue;
      const stairSym = symbolTable.elementsById.get(stair.id);
      if (!stairSym) continue;
      const stairDesignAxes = ir.designAxes.filter(
        (ax) => ax.ownerKind === "stair" && ax.hostId === stair.id && ax.floorId === floorId,
      );
      chunks.push(
        buildStair40Record(stair, stairSym, encoded, formatVersion, deterministicSeed, {
          floorHeightM: stairFloorHeightM,
          designAxes: stairDesignAxes,
        }),
      );
    }

    return { count: chunks.length, bytes: concatUint8Arrays(chunks) };
  };

  // 4d. Ek katlar (`floors[N-1 .. 1]`): YUKARIDAN AŞAĞIYA sırayla taban katın tam önüne (`rel=0`)!
  const fallbackFloorHykN = ir.projectSeismic.liveLoadParticipationN ?? sharedFloorHykN ?? 0.3;
  if (ir.floors.length > 1) {
    const upperFloorBlocks: Uint8Array[] = [];
    for (let ordinal = ir.floors.length - 1; ordinal >= 1; ordinal--) {
      const floor = ir.floors[ordinal]!;
      const floorElems = buildFloorElementsPayload(floor.id);
      upperFloorBlocks.push(
        buildAdditionalFloorBlock(
          floor,
          ordinal,
          modelBounds,
          encoded,
          v11Schema,
          rawBaseFloorV10,
          floorElems.count,
          floorElems.bytes,
          fallbackFloorHykN,
        ),
      );
    }
    splices.push({
      start: floorAnchor.nameLenOffset,
      end: floorAnchor.nameLenOffset,
      replacement: concatUint8Arrays(upperFloorBlocks),
      label: "upperFloors.beforeBaseFloor",
    });
  }

  // 4e. Taban kat (`floors[0]`): adı, kot/tavan, kat-bazlı HYK ve kat-içi `layerEndSig + 17` eleman konteyneri
  const firstFloor = ir.floors[0]!;
  const firstFloorElems = buildFloorElementsPayload(firstFloor.id);
  const firstFloorSplices = patchFirstFloorInBackbone(
    work,
    floorAnchor,
    firstFloor,
    modelBounds,
    encoded,
    v11Schema,
    firstFloorElems.count,
    firstFloorElems.bytes,
    fallbackFloorHykN,
  );
  splices.push(...firstFloorSplices);

  // 4f. Dinamik R1 malzeme tablosu güncellemesi (`TEMEL TASARIM ZARFI + 104 + n*20 + 18`)
  const r1Splices = patchR1PrimaryConcreteMaterial(work, primaryConcrete, encoded, primarySteel);
  splices.push(...r1Splices);

  // 5. Tüm değişken uzunluklu splice'ları tek geçişte uygula ve relocation döngü denetimi çalıştır
  const { bytes: out, orderedSplices } = applyRelocatedSplices(work, splices);
  relocationEngine.resolveAll(out, orderedSplices);

  // 6. v11 ticari kilit baytlarını (`lockStudent=0, lockDemo=0`) kesin garantiye al
  if (targetFormat === "ide11") {
    const outView = new DataView(out.buffer, out.byteOffset, out.byteLength);
    const nameLen = outView.getUint32(96, true);
    const previewLenOff = 112 + nameLen;
    if (previewLenOff + 4 <= out.byteLength) {
      const previewEnd = previewLenOff + 4 + outView.getUint32(previewLenOff, true);
      if (previewEnd + 34 <= out.byteLength && outView.getUint32(previewEnd + 30, true) === 0x5ce) {
        out[previewEnd + 28] = 0;
        out[previewEnd + 29] = 0;
      }
    }
  }

  // 7. Taşıyıcı başlığını (formatVersion @74, encodedFlag @78, byteLength @79, CRC32 @83) mühürle
  sealIdeCarrierHeader(out, {
    formatVersion,
    encodedFlag: encoded ? 1 : 0,
  });

  const sha256 = sha256BytesHex(out);

  return {
    ok: true,
    format: targetFormat,
    formatVersion,
    bytes: out,
    sha256,
    diagnostics,
    symbolTable,
    coverageReport,
  };
}
