/**
 * Tip-18 Perde Boşluğu (`IDE_DIO_ENTITY`) Çift-Format (`v11` & `v10 201091`) Yazıcısı (`writers/wall-opening-dio-writer.ts`).
 *
 * Kanıtlı Faz 3 (v11) & Faz 9 (v10) Grameri (`faz3-grammar.json`, `faz9-grammar.json`):
 * - Ortak başlık (`buildNativeCommonRecord`):
 *   - `primitiveType = 18`, `points = [p1, p2]` (perde ekseni üzerinde boşluk uçları), `layerId = 95`
 *   - `nativeZ = sillElevationM`: v11'de `2 × sillElevationM`, v10'da `1 × sillElevationM` (`v === 0` kapı vs `v > 0` pencere!)
 *   - `width = hostWall.thicknessM`: v11'de `3 × hostThicknessM`, v10'da `1 × hostThicknessM`
 *   - `refsList0 = []`, `relationsList1 = []`, **`refsList2 = [hostWallNativeId]`**
 *   - `color = 1000000003`
 * - Kuyruk:
 *   - v11 (`v11DioTail`, `38105 B`): `end - 536` (`positionOffset`), `end - 528` (`u32 alignMode = 2`),
 *     `end - 524` (`width`), `end - 516` (`height`), `end - 484` (`hostThickness`) (`f64_bf`)
 *   - v10 (`v10DioTail`, `38418 B`): `end - 423` (`positionOffset`), `end - 415` (`u32 alignMode = 2`),
 *     `end - 411` (`width`), `end - 403` (`height`), `end - 371` (`hostThickness`) (`f64_le`)
 */

import type {
  Point2D,
  ShearWallEntityV2,
  ShearWallOpeningEntityV2,
} from "../../document-v2";
import { resolveShearWallLateralOffsetM } from "../semantic-ir";
import type { ElementSymbolEntry } from "../symbol-linker";
import {
  V10_DIO_TAIL_REL_END,
  loadV10PanelTemplate,
} from "../templates/v10-panel-templates";
import {
  V11_DIO_TAIL_REL_END,
  loadV11PanelTemplate,
} from "../templates/v11-panel-templates";
import {
  NATIVE_ELEMENT_COLORS,
  buildNativeCommonRecord,
  computeLineFootprint,
  computePointsBbox,
  writeEncodedOrPlainF64,
} from "./common-record";

const PRIMITIVE_WALL_OPENING_DIO = 18;

/** Perde ekseni üzerinde `uOffsetM .. uOffsetM + widthM` boşluk uç noktalarını çözer. */
export function resolveWallOpeningAxisPoints(
  opening: ShearWallOpeningEntityV2,
  hostWall: ShearWallEntityV2,
): [Point2D, Point2D] {
  const dx = hostWall.end.x - hostWall.start.x;
  const dy = hostWall.end.y - hostWall.start.y;
  const wallLen = Math.hypot(dx, dy);
  if (!Number.isFinite(wallLen) || wallLen < 1e-8) {
    throw new Error(`Boşluk ("${opening.name}") sahip perdesi ("${hostWall.name}") sıfır uzunluklu.`);
  }
  const ux = dx / wallLen;
  const uy = dy / wallLen;
  const p1: Point2D = {
    x: hostWall.start.x + ux * opening.uOffsetM,
    y: hostWall.start.y + uy * opening.uOffsetM,
  };
  const p2: Point2D = {
    x: hostWall.start.x + ux * (opening.uOffsetM + opening.widthM),
    y: hostWall.start.y + uy * (opening.uOffsetM + opening.widthM),
  };
  return [p1, p2];
}

export function buildWallOpeningDioRecord(
  opening: ShearWallOpeningEntityV2,
  hostWall: ShearWallEntityV2,
  symbol: ElementSymbolEntry,
  hostWallNativeId: number,
  encoded: boolean,
  deterministicSeed: number,
): Uint8Array {
  const [p1, p2] = resolveWallOpeningAxisPoints(opening, hostWall);
  const hostLateralOffset = resolveShearWallLateralOffsetM(hostWall);
  const footprint = computeLineFootprint(p1, p2, hostWall.thicknessM, hostLateralOffset);
  const bbox = computePointsBbox(footprint);

  // v === 0 (kapı sınır çentiği) vs v > 0 (pencere iç halkası) kesin ayrımı
  const sillElevationM =
    opening.boundaryKind === "bottomNotch_v0" ? 0 : opening.vBottomM;
  if (opening.boundaryKind === "interiorHole_vPos" && !(sillElevationM > 0)) {
    throw new Error(
      `Pencere iç halkası ("${opening.name}") için alt kot (vBottomM) pozitif olmalıdır; bulunan: ${sillElevationM}.`,
    );
  }

  const tail = encoded
    ? loadV11PanelTemplate("dioTail")
    : loadV10PanelTemplate("dioTail");
  const relEnd = encoded ? V11_DIO_TAIL_REL_END : V10_DIO_TAIL_REL_END;
  const tailView = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);

  // Perde ekseni konum hizalaması (`base - 137 = u32 alignMode`, `base - 145 = f64 offsetM`):
  // `alignMode = 2` (merkez referanslı): `offset = (uOffsetM + widthM / 2) - wallLen / 2`.
  // v10 şablonundaki donör kalıntısı (`mode = 0, offset = 0.70 m`) temizlenerek v11 ile birebir hizalanır.
  const wallLen = Math.hypot(
    hostWall.end.x - hostWall.start.x,
    hostWall.end.y - hostWall.start.y,
  );
  const rawCenterOffsetM = opening.uOffsetM + opening.widthM / 2 - wallLen / 2;
  const centerOffsetM = Math.abs(rawCenterOffsetM) < 1e-9 ? 0 : rawCenterOffsetM;

  writeEncodedOrPlainF64(
    tail,
    tailView,
    tail.byteLength + relEnd.positionOffset,
    centerOffsetM,
    encoded,
  );
  tailView.setUint32(tail.byteLength + relEnd.positionAlignMode, 2, true);
  writeEncodedOrPlainF64(
    tail,
    tailView,
    tail.byteLength + relEnd.openingWidth,
    opening.widthM,
    encoded,
  );
  writeEncodedOrPlainF64(
    tail,
    tailView,
    tail.byteLength + relEnd.openingHeight,
    opening.heightM,
    encoded,
  );
  writeEncodedOrPlainF64(
    tail,
    tailView,
    tail.byteLength + relEnd.hostThickness,
    hostWall.thicknessM,
    encoded,
  );

  return buildNativeCommonRecord({
    primitiveType: PRIMITIVE_WALL_OPENING_DIO,
    points: [p1, p2],
    nativeId: symbol.nativeId,
    nativeZ: sillElevationM,
    width: hostWall.thicknessM,
    layerId: 95,
    rotation: 0,
    lateralOffset: 0,
    bbox,
    name: opening.name,
    color: NATIVE_ELEMENT_COLORS.wallOpening,
    encoded,
    deterministicSeed,
    refsList0: [],
    relationsList1: [],
    refsList2: [hostWallNativeId],
    extraAttributes: tail,
  });
}
