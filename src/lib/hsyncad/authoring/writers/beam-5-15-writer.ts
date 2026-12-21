/**
 * Tip 5 `IDE_BEAM_ENTITY` Yazıcısı (`writers/beam-5-15-writer.ts`).
 *
 * Gerçek ideCAD Tip-5 kiriş grameri (0 PII, 0 F9 analiz sonucu):
 * - Ortak başlık: `primType=5`, `count=2`, `width=bM` (v11'de `×3` Blowfish), `layerId=103`,
 *   `lateralOffset=resolvedLateralOffsetM` (ters yönlü yüz hizası korumalı), `relationsList1`
 *   (saplama/mesnet bağlantı `nativeId`'leri), `color=1000000001`.
 * - Gerçek kiriş kuyruğu:
 *   - `pre` (`535 B` v11 / `531 B` v10): `tag@258 = 1`, `height@262 = hM`.
 *   - String 1: CP1254 kesit etiketi (`"25/50"`).
 *   - `mid` (`92 B`).
 *   - String 2: CP1254 ad+kesit etiketi (`"K101 25/50"`).
 *   - `post` (`1.288 B` v11 / `1.101 B` v10):
 *     - `@0`: `wallLoadCustom` (`tf/m²`, `unitWeightKnM2 / 10`).
 *     - `@8`: `wallLoadCatalogId` (`u32`: `2` = 19 cm tuğla `0.32 tf/m²`, `0` = özel/yok).
 *     - `@12`: `wallHeight` (`m`; `wallLoadSpec.wallHeightM` veya `0`).
 *     - 3 boş alt-akış (`magic = formatVersion`, `rawLen = 4`, tamamı sıfır).
 */

import type { SemanticBeamIR } from "../semantic-ir";
import type { ElementSymbolEntry, SymbolTable } from "../symbol-linker";
import { encodeStrictCp1254NulString } from "../relocation-engine";
import {
  V10_SUBSTREAM_MAGIC_OFFSETS,
  loadV10RecordTemplate,
} from "../templates/v10-record-templates";
import {
  V11_SUBSTREAM_MAGIC_OFFSETS,
  loadV11RecordTemplate,
} from "../templates/v11-record-templates";
import {
  NATIVE_ELEMENT_COLORS,
  buildNativeCommonRecord,
  computeLineFootprint,
  computePointsBbox,
  concatUint8Arrays,
  writeEncodedOrPlainF64,
} from "./common-record";
import {
  patchBeamRebarInPost,
  type ResolvedBeamRebarSpec,
} from "./r4-rebar-writer";

const PRIMITIVE_BEAM = 5;

function formatCmValue(meters: number): string {
  return String(Number((meters * 100).toFixed(5)));
}

function patchSubstreamMagics(
  buf: Uint8Array,
  offsets: readonly number[],
  formatVersion: number,
): void {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  for (const off of offsets) {
    view.setUint32(off, formatVersion, true);
  }
}

export function buildBeam5Record(
  beam: SemanticBeamIR,
  symbol: ElementSymbolEntry,
  symbolTable: SymbolTable,
  _materialName: string,
  encoded: boolean,
  formatVersion: number,
  deterministicSeed: number,
  beamRebar?: ResolvedBeamRebarSpec,
): Uint8Array {
  const points = [beam.start, beam.end];
  const footprint = computeLineFootprint(
    beam.start,
    beam.end,
    beam.bM,
    beam.resolvedLateralOffsetM,
  );
  const bbox = computePointsBbox(footprint);

  // Saplama / mesnet bağlantı nativeId referans listesi (`ref1` = relations)
  const relations: number[] = [];
  if (beam.startConnectionEntityId) {
    const target = symbolTable.elementsById.get(beam.startConnectionEntityId);
    if (target && !relations.includes(target.nativeId)) {
      relations.push(target.nativeId);
    }
  }
  if (beam.endConnectionEntityId) {
    const target = symbolTable.elementsById.get(beam.endConnectionEntityId);
    if (target && !relations.includes(target.nativeId)) {
      relations.push(target.nativeId);
    }
  }

  const pre = encoded
    ? loadV11RecordTemplate("beamPre")
    : loadV10RecordTemplate("beamPre");
  const mid = encoded
    ? loadV11RecordTemplate("beamMid")
    : loadV10RecordTemplate("beamMid");
  const post = encoded
    ? loadV11RecordTemplate("beamPost")
    : loadV10RecordTemplate("beamPost");

  const preView = new DataView(pre.buffer, pre.byteOffset, pre.byteLength);
  const postView = new DataView(post.buffer, post.byteOffset, post.byteLength);

  // Kiriş kesit yüksekliği (`afterColor + 262`)
  preView.setUint32(258, 1, true);
  writeEncodedOrPlainF64(pre, preView, 262, beam.hM, encoded);

  // Kesit ve ad+kesit CP1254 etiketleri (`"25/50"`, `"K101 25/50"`)
  const sectionLabel = `${formatCmValue(beam.bM)}/${formatCmValue(beam.hM)}`;
  const sectionLabelBytes = encodeStrictCp1254NulString(sectionLabel);
  const fullLabelBytes = encodeStrictCp1254NulString(`${beam.name} ${sectionLabel}`);

  // 10580 duvar yükü native alanları (`afterStr2 + 0, +8, +12`)
  if (beam.wallLoadSpec) {
    const unitWeightTfM2 = beam.wallLoadSpec.unitWeightKnM2 / 10;
    const catalogId = Math.abs(beam.wallLoadSpec.unitWeightKnM2 - 3.2) < 0.05 ? 2 : 0;
    writeEncodedOrPlainF64(post, postView, 0, unitWeightTfM2, encoded);
    postView.setUint32(8, catalogId, true);
    writeEncodedOrPlainF64(post, postView, 12, beam.wallLoadSpec.wallHeightM, encoded);
  } else {
    writeEncodedOrPlainF64(post, postView, 0, 0, encoded);
    postView.setUint32(8, 0, true);
    writeEncodedOrPlainF64(post, postView, 12, 0, encoded);
  }

  patchSubstreamMagics(
    post,
    encoded ? V11_SUBSTREAM_MAGIC_OFFSETS.beamPost : V10_SUBSTREAM_MAGIC_OFFSETS.beamPost,
    formatVersion,
  );

  // R4 kiriş donatı bloğu (hem v10 @662 hem v11 @678 kanıtlı ofset!)
  if (beamRebar) {
    patchBeamRebarInPost(post, beamRebar, encoded);
  }

  const tail = concatUint8Arrays([pre, sectionLabelBytes, mid, fullLabelBytes, post]);

  return buildNativeCommonRecord({
    primitiveType: PRIMITIVE_BEAM,
    points,
    nativeId: symbol.nativeId,
    nativeZ: beam.topOffsetM,
    width: beam.bM,
    layerId: symbol.layerId,
    rotation: 0,
    lateralOffset: beam.resolvedLateralOffsetM,
    bbox,
    name: beam.name,
    color: NATIVE_ELEMENT_COLORS.beam,
    encoded,
    deterministicSeed,
    relationsList1: relations,
    extraAttributes: tail,
  });
}
