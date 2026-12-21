/**
 * Deterministik Sembol Bağlayıcı (`symbol-linker.ts`).
 *
 * - Mantıksal `FloorId / MaterialId / ElementId / StyleSymbol (#1885 & düz gövde)`
 *   -> deterministik hedef `nativeId` ve sembolik indeks tahsis eder.
 * - Aynı isimli iki kat ASLA aynı sayaca veya `nativeId`'ye bağlanmaz (`floor.id` anahtarı).
 * - `#1885` ve düz gövde çizgi-tipi / katman biçemleri sıra varsayımıyla değil
 *   `(kind, name)` sembolik anahtarıyla (`linetype:CONTINUOUS`, `layer:Kiriş` vb.) bağlanır.
 */

import { decodeCp1254 } from "../ide-import/cp1254";
import { computeIdeMaterialHash } from "../ide-import/ide-r1-r5";
import { deriveRaftEdgeDescriptors, type SemanticExportIR } from "./semantic-ir";

export interface FloorSymbolEntry {
  floorId: string;
  name: string;
  ordinal: number;
  nativeId: number;
  elevationM: number;
  heightM: number;
}

export interface MaterialSymbolEntry {
  materialId: string;
  name: string;
  kind: "concrete" | "steel";
  nativeId: number;
  nameHash: number;
}

export interface ElementSymbolEntry {
  elementId: string;
  kind:
    | "axis"
    | "column"
    | "beam"
    | "shearWall"
    | "wallOpening"
    | "slab"
    | "slabHole"
    | "bandBeam"
    | "linearLoad10030"
    | "raftEdge"
    | "raftFoundation"
    | "raftHole"
    | "continuousFooting"
    | "padFooting"
    | "tieBeam"
    | "stair";
  name: string;
  floorId: string;
  floorOrdinal: number;
  nativeId: number;
  primitiveType: number;
  layerSymbolKey: string;
  layerId: number;
  lineTypeSymbolKey: string;
}

export interface StyleSymbolEntry {
  key: string;
  kind: "linetype" | "layer" | "styleFile";
  name: string;
  symbolIndex: number;
  nameHash: number;
  firstBackboneOffset: number;
  occurrences: number;
}

export interface SymbolTable {
  floorsById: Map<string, FloorSymbolEntry>;
  materialsById: Map<string, MaterialSymbolEntry>;
  elementsById: Map<string, ElementSymbolEntry>;
  stylesByKey: Map<string, StyleSymbolEntry>;
  nativeIdToLogicalId: Map<number, string>;
  /** N1 çapraz doğrulaması için kanonik katman eşleme tablosu (katman adı -> sıra indeksi). */
  canonicalLayerOrder: string[];
}

/** ideCAD gerçek native yapısal katman kimlikleri (`S1..S4`, Faz 3, Faz 4 & Faz 5 canlı doğrulama ile uyumlu). */
const CANONICAL_LAYER_IDS: Record<string, number> = {
  Aks: 1,
  Kolon: 1,
  Kiriş: 103,
  Perde: 45,
  "Perde Boşluğu": 95,
  Döşeme: 66,
  "Döşeme Boşluğu": 66,
  "Bant Kiriş": 69,
  "Çizgisel Yük": 1,
  "Radye Kenarı": 1,
  "Radye Temel": 66,
  "S. Temel": 1,
  "Tekil Temel": 66,
  "Bağ Kirişi": 103,
  Merdiven: 1,
  Standart: 1,
};

const KNOWN_LINETYPE_NAMES = new Set([
  "CONTINUOUS",
  "DASHED",
  "DASHED2",
  "DASHED4",
  "CENTER",
  "CENTER2",
  "CENTER4",
  "HIDDEN",
  "HIDDEN2",
  "HIDDEN4",
  "HIDDEN8",
  "DOT",
  "DOT2",
  "DOT4",
  "DASHDOT",
  "DASHDOT2",
  "DASHDOT4",
  "BORDER",
  "BORDER2",
  "BORDER4",
  "BORDERX2",
  "PHANTOM",
  "PHANTOM2",
  "PHANTOM4",
]);

const KNOWN_LAYER_NAMES = new Set([
  "Standart",
  "Eskiz",
  "Aks",
  "Arazi",
  "Aşık",
  "Bağ Kirişi",
  "Çatı",
  "Döşeme",
  "Döşeme Boşluğu",
  "Duvar",
  "Kiriş",
  "Kolon",
  "Perde",
  "S. Temel",
  "Tekil Temel",
  "Kuyu Temel",
]);

/**
 * Omurgadaki düz gövde (veya mevcutsa `#1885` benzeri) çizgi-tipi, katman ve `.STY`
 * biçem sembollerini sıra varsayımı olmadan `(kind, name)` anahtarıyla indeksler.
 */
export function scanBackboneStyleSymbols(backboneBytes: Uint8Array): {
  stylesByKey: Map<string, StyleSymbolEntry>;
  canonicalLayerOrder: string[];
} {
  const view = new DataView(
    backboneBytes.buffer,
    backboneBytes.byteOffset,
    backboneBytes.byteLength,
  );
  const stylesByKey = new Map<string, StyleSymbolEntry>();
  const canonicalLayerOrder: string[] = [];
  let nextIndex = 1;

  const register = (kind: StyleSymbolEntry["kind"], name: string, offset: number): void => {
    const key = `${kind}:${name}`;
    const existing = stylesByKey.get(key);
    if (existing) {
      existing.occurrences++;
      return;
    }
    stylesByKey.set(key, {
      key,
      kind,
      name,
      symbolIndex: nextIndex++,
      nameHash: computeIdeMaterialHash(name),
      firstBackboneOffset: offset,
      occurrences: 1,
    });
    if (kind === "layer") {
      canonicalLayerOrder.push(name);
    }
  };

  for (let i = 88; i + 5 < backboneBytes.length; i++) {
    const slen = view.getUint32(i, true);
    if (slen < 2 || slen > 80 || i + 4 + slen > backboneBytes.length || backboneBytes[i + 3 + slen] !== 0) {
      continue;
    }
    let printable = true;
    for (let j = i + 4; j < i + 3 + slen; j++) {
      const b = backboneBytes[j]!;
      if (b < 32 || b === 127 || b === 255) {
        printable = false;
        break;
      }
    }
    if (!printable) continue;
    const text = decodeCp1254(backboneBytes.subarray(i + 4, i + 3 + slen));

    if (KNOWN_LINETYPE_NAMES.has(text)) {
      register("linetype", text, i);
      i += 3 + slen;
    } else if (KNOWN_LAYER_NAMES.has(text)) {
      register("layer", text, i);
      i += 3 + slen;
    } else if (/^[A-Z0-9_]+\.STY$/i.test(text)) {
      register("styleFile", text, i);
      i += 3 + slen;
    }
  }

  return { stylesByKey, canonicalLayerOrder };
}

function resolveLayerId(layerName: string, fallback: number): number {
  return CANONICAL_LAYER_IDS[layerName] ?? fallback;
}

/**
 * `SemanticExportIR` + omurga baytlarından tam deterministik `SymbolTable` üretir.
 * Aynı isimli iki kat her zaman ayrı `ordinal` ve ayrı `nativeId` alır.
 */
export function buildSymbolTable(ir: SemanticExportIR, backboneBytes: Uint8Array): SymbolTable {
  const { stylesByKey, canonicalLayerOrder } = scanBackboneStyleSymbols(backboneBytes);

  const floorsById = new Map<string, FloorSymbolEntry>();
  const materialsById = new Map<string, MaterialSymbolEntry>();
  const elementsById = new Map<string, ElementSymbolEntry>();
  const nativeIdToLogicalId = new Map<number, string>();

  // 1. Katlar: benzersiz ordinal (0, 1, 2, ...) ve deterministik floor nativeId (10001+)
  let nextFloorNativeId = 10001;
  ir.floors.forEach((floor, ordinal) => {
    const nativeId = nextFloorNativeId++;
    floorsById.set(floor.id, {
      floorId: floor.id,
      name: floor.name,
      ordinal,
      nativeId,
      elevationM: floor.elevationM,
      heightM: floor.heightM,
    });
    nativeIdToLogicalId.set(nativeId, `floor:${floor.id}`);
  });

  // 2. Malzemeler: beton nativeId=1 (omurga R1 mat[0] uyumlu), çelik nativeId=3, ekler 10+
  let nextExtraMatId = 10;
  let assignedPrimaryConcrete = false;
  let assignedPrimarySteel = false;
  for (const mat of ir.materials) {
    let nativeId: number;
    if (mat.kind === "concrete" && !assignedPrimaryConcrete) {
      nativeId = 1;
      assignedPrimaryConcrete = true;
    } else if (mat.kind === "steel" && !assignedPrimarySteel) {
      nativeId = 3;
      assignedPrimarySteel = true;
    } else {
      nativeId = nextExtraMatId++;
    }
    materialsById.set(mat.id, {
      materialId: mat.id,
      name: mat.name,
      kind: mat.kind,
      nativeId,
      nameHash: computeIdeMaterialHash(mat.name),
    });
    nativeIdToLogicalId.set(nativeId, `material:${mat.id}`);
  }

  // 3. Elemanlar: deterministik artan nativeId (500001+), kat sırası + eleman türü + mantıksal ID
  let nextElementNativeId = 500001;

  for (const axis of ir.axes) {
    const floorSym = floorsById.get(axis.floorId);
    const nativeId = nextElementNativeId++;
    const layerSymbolKey = stylesByKey.has(`layer:${axis.layer}`) ? `layer:${axis.layer}` : "layer:Aks";
    const lineTypeSymbolKey = stylesByKey.has("linetype:CENTER2") ? "linetype:CENTER2" : "linetype:CONTINUOUS";
    elementsById.set(axis.id, {
      elementId: axis.id,
      kind: "axis",
      name: axis.name,
      floorId: axis.floorId,
      floorOrdinal: floorSym?.ordinal ?? 0,
      nativeId,
      primitiveType: 6,
      layerSymbolKey,
      layerId: resolveLayerId(axis.layer, CANONICAL_LAYER_IDS.Aks!),
      lineTypeSymbolKey,
    });
    nativeIdToLogicalId.set(nativeId, `axis:${axis.id}`);
  }

  for (const col of ir.columns) {
    const floorSym = floorsById.get(col.floorId);
    const nativeId = nextElementNativeId++;
    const layerSymbolKey = stylesByKey.has(`layer:${col.layer}`) ? `layer:${col.layer}` : "layer:Kolon";
    elementsById.set(col.id, {
      elementId: col.id,
      kind: "column",
      name: col.name,
      floorId: col.floorId,
      floorOrdinal: floorSym?.ordinal ?? 0,
      nativeId,
      primitiveType: 4,
      layerSymbolKey,
      layerId: resolveLayerId(col.layer, CANONICAL_LAYER_IDS.Kolon!),
      lineTypeSymbolKey: "linetype:CONTINUOUS",
    });
    nativeIdToLogicalId.set(nativeId, `column:${col.id}`);
  }

  for (const beam of ir.beams) {
    const floorSym = floorsById.get(beam.floorId);
    const nativeId = nextElementNativeId++;
    const layerSymbolKey = stylesByKey.has(`layer:${beam.layer}`) ? `layer:${beam.layer}` : "layer:Kiriş";
    elementsById.set(beam.id, {
      elementId: beam.id,
      kind: "beam",
      name: beam.name,
      floorId: beam.floorId,
      floorOrdinal: floorSym?.ordinal ?? 0,
      nativeId,
      primitiveType: 5,
      layerSymbolKey,
      layerId: resolveLayerId(beam.layer, CANONICAL_LAYER_IDS.Kiriş!),
      lineTypeSymbolKey: "linetype:CONTINUOUS",
    });
    nativeIdToLogicalId.set(nativeId, `beam:${beam.id}`);
  }

  for (const wall of ir.shearWalls) {
    const floorSym = floorsById.get(wall.floorId);
    const nativeId = nextElementNativeId++;
    const layerSymbolKey = stylesByKey.has(`layer:${wall.layer}`) ? `layer:${wall.layer}` : "layer:Perde";
    elementsById.set(wall.id, {
      elementId: wall.id,
      kind: "shearWall",
      name: wall.name,
      floorId: wall.floorId,
      floorOrdinal: floorSym?.ordinal ?? 0,
      nativeId,
      primitiveType: 17,
      layerSymbolKey,
      layerId: CANONICAL_LAYER_IDS.Perde!,
      lineTypeSymbolKey: "linetype:CONTINUOUS",
    });
    nativeIdToLogicalId.set(nativeId, `shearWall:${wall.id}`);
  }

  for (const op of ir.openings) {
    if (op.ownerKind !== "shearWall") continue;
    const floorSym = floorsById.get(op.floorId);
    const nativeId = nextElementNativeId++;
    elementsById.set(op.id, {
      elementId: op.id,
      kind: "wallOpening",
      name: op.name,
      floorId: op.floorId,
      floorOrdinal: floorSym?.ordinal ?? 0,
      nativeId,
      primitiveType: 18,
      layerSymbolKey: "layer:Perde",
      layerId: CANONICAL_LAYER_IDS["Perde Boşluğu"]!,
      lineTypeSymbolKey: "linetype:CONTINUOUS",
    });
    nativeIdToLogicalId.set(nativeId, `wallOpening:${op.id}`);
  }

  for (const slab of ir.slabs) {
    const floorSym = floorsById.get(slab.floorId);
    const nativeId = nextElementNativeId++;
    const layerSymbolKey = stylesByKey.has(`layer:${slab.layer}`) ? `layer:${slab.layer}` : "layer:Döşeme";
    elementsById.set(slab.id, {
      elementId: slab.id,
      kind: "slab",
      name: slab.name,
      floorId: slab.floorId,
      floorOrdinal: floorSym?.ordinal ?? 0,
      nativeId,
      primitiveType: 7,
      layerSymbolKey,
      layerId: CANONICAL_LAYER_IDS.Döşeme!,
      lineTypeSymbolKey: "linetype:CONTINUOUS",
    });
    nativeIdToLogicalId.set(nativeId, `slab:${slab.id}`);
  }

  for (const op of ir.openings) {
    if (op.ownerKind !== "slab") continue;
    const floorSym = floorsById.get(op.floorId);
    const nativeId = nextElementNativeId++;
    elementsById.set(op.id, {
      elementId: op.id,
      kind: "slabHole",
      name: "",
      floorId: op.floorId,
      floorOrdinal: floorSym?.ordinal ?? 0,
      nativeId,
      primitiveType: 13,
      layerSymbolKey: "layer:Döşeme Boşluğu",
      layerId: CANONICAL_LAYER_IDS["Döşeme Boşluğu"]!,
      lineTypeSymbolKey: "linetype:CONTINUOUS",
    });
    nativeIdToLogicalId.set(nativeId, `slabHole:${op.id}`);
  }

  for (const band of ir.bandBeams) {
    const floorSym = floorsById.get(band.floorId);
    const nativeId = nextElementNativeId++;
    const layerSymbolKey = stylesByKey.has(`layer:${band.layer}`) ? `layer:${band.layer}` : "layer:Kiriş";
    elementsById.set(band.id, {
      elementId: band.id,
      kind: "bandBeam",
      name: band.name,
      floorId: band.floorId,
      floorOrdinal: floorSym?.ordinal ?? 0,
      nativeId,
      primitiveType: 128,
      layerSymbolKey,
      layerId: CANONICAL_LAYER_IDS["Bant Kiriş"]!,
      lineTypeSymbolKey: "linetype:CONTINUOUS",
    });
    nativeIdToLogicalId.set(nativeId, `bandBeam:${band.id}`);
  }

  for (const ll of ir.linearLoads10030) {
    const floorSym = floorsById.get(ll.floorId);
    const nativeId = nextElementNativeId++;
    elementsById.set(ll.id, {
      elementId: ll.id,
      kind: "linearLoad10030",
      name: "",
      floorId: ll.floorId,
      floorOrdinal: floorSym?.ordinal ?? 0,
      nativeId,
      primitiveType: 36,
      layerSymbolKey: "layer:Standart",
      layerId: CANONICAL_LAYER_IDS["Çizgisel Yük"]!,
      lineTypeSymbolKey: "linetype:CONTINUOUS",
    });
    nativeIdToLogicalId.set(nativeId, `linearLoad10030:${ll.id}`);
  }

  // Faz 5: Temeller (Radye+Kenarlar, Sürekli, Tekil, Bağ Kirişi), Tip-13 Radye Boşluğu & Merdiven Tip-40
  for (const fnd of ir.foundations) {
    const floorSym = floorsById.get(fnd.floorId);
    if (fnd.foundationKind === "raft") {
      const edges = deriveRaftEdgeDescriptors(fnd);
      for (const edge of edges) {
        const edgeNativeId = nextElementNativeId++;
        elementsById.set(edge.id, {
          elementId: edge.id,
          kind: "raftEdge",
          name: edge.name,
          floorId: fnd.floorId,
          floorOrdinal: floorSym?.ordinal ?? 0,
          nativeId: edgeNativeId,
          primitiveType: 45,
          layerSymbolKey: "layer:Standart",
          layerId: CANONICAL_LAYER_IDS["Radye Kenarı"]!,
          lineTypeSymbolKey: "linetype:CONTINUOUS",
        });
        nativeIdToLogicalId.set(edgeNativeId, `raftEdge:${edge.id}`);
      }
      const raftNativeId = nextElementNativeId++;
      elementsById.set(fnd.id, {
        elementId: fnd.id,
        kind: "raftFoundation",
        name: fnd.name,
        floorId: fnd.floorId,
        floorOrdinal: floorSym?.ordinal ?? 0,
        nativeId: raftNativeId,
        primitiveType: 7,
        layerSymbolKey: "layer:Döşeme",
        layerId: CANONICAL_LAYER_IDS["Radye Temel"]!,
        lineTypeSymbolKey: "linetype:CONTINUOUS",
      });
      nativeIdToLogicalId.set(raftNativeId, `raftFoundation:${fnd.id}`);
    } else if (fnd.foundationKind === "continuous") {
      const nativeId = nextElementNativeId++;
      elementsById.set(fnd.id, {
        elementId: fnd.id,
        kind: "continuousFooting",
        name: fnd.name,
        floorId: fnd.floorId,
        floorOrdinal: floorSym?.ordinal ?? 0,
        nativeId,
        primitiveType: 12,
        layerSymbolKey: stylesByKey.has("layer:S. Temel") ? "layer:S. Temel" : "layer:Standart",
        layerId: CANONICAL_LAYER_IDS["S. Temel"]!,
        lineTypeSymbolKey: "linetype:CONTINUOUS",
      });
      nativeIdToLogicalId.set(nativeId, `continuousFooting:${fnd.id}`);
    } else if (fnd.foundationKind === "isolated") {
      const nativeId = nextElementNativeId++;
      elementsById.set(fnd.id, {
        elementId: fnd.id,
        kind: "padFooting",
        name: fnd.name,
        floorId: fnd.floorId,
        floorOrdinal: floorSym?.ordinal ?? 0,
        nativeId,
        primitiveType: 28,
        layerSymbolKey: stylesByKey.has("layer:Tekil Temel") ? "layer:Tekil Temel" : "layer:Döşeme",
        layerId: CANONICAL_LAYER_IDS["Tekil Temel"]!,
        lineTypeSymbolKey: "linetype:CONTINUOUS",
      });
      nativeIdToLogicalId.set(nativeId, `padFooting:${fnd.id}`);
    } else if (fnd.foundationKind === "tieBeam") {
      const nativeId = nextElementNativeId++;
      elementsById.set(fnd.id, {
        elementId: fnd.id,
        kind: "tieBeam",
        name: fnd.name,
        floorId: fnd.floorId,
        floorOrdinal: floorSym?.ordinal ?? 0,
        nativeId,
        primitiveType: 15,
        layerSymbolKey: stylesByKey.has("layer:Bağ Kirişi") ? "layer:Bağ Kirişi" : "layer:Kiriş",
        layerId: CANONICAL_LAYER_IDS["Bağ Kirişi"]!,
        lineTypeSymbolKey: "linetype:CONTINUOUS",
      });
      nativeIdToLogicalId.set(nativeId, `tieBeam:${fnd.id}`);
    }
  }

  for (const op of ir.openings) {
    if (op.ownerKind !== "raft") continue;
    const floorSym = floorsById.get(op.floorId);
    const nativeId = nextElementNativeId++;
    elementsById.set(op.id, {
      elementId: op.id,
      kind: "raftHole",
      name: "",
      floorId: op.floorId,
      floorOrdinal: floorSym?.ordinal ?? 0,
      nativeId,
      primitiveType: 13,
      layerSymbolKey: "layer:Döşeme Boşluğu",
      layerId: CANONICAL_LAYER_IDS["Döşeme Boşluğu"]!,
      lineTypeSymbolKey: "linetype:CONTINUOUS",
    });
    nativeIdToLogicalId.set(nativeId, `raftHole:${op.id}`);
  }

  for (const stair of ir.stairs) {
    const floorSym = floorsById.get(stair.floorId);
    const nativeId = nextElementNativeId++;
    elementsById.set(stair.id, {
      elementId: stair.id,
      kind: "stair",
      name: stair.name,
      floorId: stair.floorId,
      floorOrdinal: floorSym?.ordinal ?? 0,
      nativeId,
      primitiveType: 40,
      layerSymbolKey: "layer:Standart",
      layerId: CANONICAL_LAYER_IDS.Merdiven!,
      lineTypeSymbolKey: "linetype:CONTINUOUS",
    });
    nativeIdToLogicalId.set(nativeId, `stair:${stair.id}`);
  }

  return {
    floorsById,
    materialsById,
    elementsById,
    stylesByKey,
    nativeIdToLogicalId,
    canonicalLayerOrder,
  };
}
