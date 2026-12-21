/**
 * Sürekli Temel (`IDE_FOUNDATION_ENTITY`, `primitiveType = 12`, `layer = 1`)
 * Çift-Format (`v11` Blowfish ECB & `v10 201091` düz IEEE-754 LE) İkili Yazıcısı (`writers/continuous-footing-12-writer.ts`).
 *
 * Kanıtlı Faz 5 (v11) & Faz 9 (v10) Grameri:
 * - v11 (`encoded=true`): `r0=0` sentez kayıt uzunluğu (`TK01` 4 karakter ad): **`1388 B`** (`138 B` başlık + `1250 B` `afterColor`).
 * - v10 (`encoded=false`, `faz9-grammar.json`): `fatih_yildirim.ide10` `ST01` -> F9-temiz 0-PII `5545 B` `afterColor`,
 *   aynı ofsetlerde `cantileversAndSteps6x @37..77`, `heightM @85`, `bentAngleDeg @93`, `stemWidthM @189` (düz LE `f64`),
 *   kesit etiketleri `@206`/`@312` gerçek boyut ve eleman adıyla güncellenir, 3 boş alt-akış magic `@5387/5442/5497` -> `formatVersion`.
 */

import type { ContinuousFoundationV2 } from "../../document-v2";
import { encodeStrictCp1254NulString } from "../relocation-engine";
import type { ElementSymbolEntry } from "../symbol-linker";
import {
  V10_CONT_FOOTING_12_OFFSETS,
  loadV10FoundationTemplate,
} from "../templates/v10-foundation-templates";
import {
  V11_CONT_FOOTING_12_OFFSETS,
  loadV11FoundationStairTemplate,
} from "../templates/v11-foundation-stair-templates";
import {
  NATIVE_ELEMENT_COLORS,
  buildNativeCommonRecord,
  computeLineFootprint,
  computePointsBbox,
  concatUint8Arrays,
  writeEncodedOrPlainF64,
} from "./common-record";

const PRIMITIVE_CONTINUOUS_FOOTING = 12;
const CONTINUOUS_FOOTING_LAYER_ID = 1;

function formatCmValue(meters: number): string {
  return String(Number((meters * 100).toFixed(5)));
}

export interface BuildContinuousFooting12Options {
  /** Üst kot farkı [m] (varsayılan `0.0`). */
  topOffsetM?: number;
  /** Pilye açısı [derece] (`cid=10470`, varsayılan `60.0`). */
  bentAngleDeg?: number;
  /** Ampatman başlangıç yüksekliği H1 [m] (varsayılan `0.20`). */
  stepH1M?: number;
  /** Ampatman bitiş yüksekliği H2 [m] (varsayılan `0.20`). */
  stepH2M?: number;
}

export function buildContinuousFooting12Record(
  footing: ContinuousFoundationV2,
  symbol: ElementSymbolEntry,
  encoded: boolean,
  formatVersion: number,
  deterministicSeed: number,
  options: BuildContinuousFooting12Options = {},
): Uint8Array {
  const dx = footing.end.x - footing.start.x;
  const dy = footing.end.y - footing.start.y;
  const len = Math.hypot(dx, dy);
  if (!Number.isFinite(len) || len < 1e-4) {
    throw new Error(`Sürekli temel ("${footing.name}") uzunluğu geçersiz (${len} m).`);
  }
  if (!Number.isFinite(footing.widthM) || footing.widthM <= 0 || footing.widthM > 20) {
    throw new Error(`Sürekli temel ("${footing.name}") genişliği geçersiz (${footing.widthM} m).`);
  }
  if (!Number.isFinite(footing.heightM) || footing.heightM <= 0 || footing.heightM > 20) {
    throw new Error(`Sürekli temel ("${footing.name}") yüksekliği geçersiz (${footing.heightM} m).`);
  }

  const ampL = Math.max(0, Number.isFinite(footing.ampatmanLeftM) ? footing.ampatmanLeftM : 0.2);
  const ampR = Math.max(0, Number.isFinite(footing.ampatmanRightM) ? footing.ampatmanRightM : 0.2);
  const stepH1 = Math.max(0, options.stepH1M ?? Math.min(0.2, footing.heightM));
  const stepH2 = Math.max(0, options.stepH2M ?? Math.min(0.2, footing.heightM));
  const bentAngleDeg = options.bentAngleDeg ?? 60.0;

  const lateralOffset = footing.widthM * 0.5 + (Number.isFinite(footing.eccentricityM) ? footing.eccentricityM : 0);
  const totalWidthForBbox = footing.widthM + ampL + ampR;
  const bbox = computePointsBbox(
    computeLineFootprint(
      footing.start,
      footing.end,
      totalWidthForBbox,
      lateralOffset + ampL,
    ),
  );

  // p+41..+81 (afterColor +37..+77): [Üst H1, Üst H2, Üst Ampatman, Alt H1, Alt H2, Alt Ampatman]
  const stepValues: readonly number[] = [stepH1, stepH2, ampL, stepH1, stepH2, ampR];
  let tailBytes: Uint8Array;

  if (encoded) {
    const tail = loadV11FoundationStairTemplate("continuousFooting12Tail");
    const view = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
    const o = V11_CONT_FOOTING_12_OFFSETS;

    for (let i = 0; i < o.cantileversAndSteps6x.length; i++) {
      writeEncodedOrPlainF64(tail, view, o.cantileversAndSteps6x[i]!, stepValues[i]!, true);
    }
    writeEncodedOrPlainF64(tail, view, o.heightM, footing.heightM, true);
    writeEncodedOrPlainF64(tail, view, o.bentAngleDeg, bentAngleDeg, true);
    writeEncodedOrPlainF64(tail, view, o.stemWidthM, footing.widthM, true);

    for (const off of o.substreamMagicOffsets) {
      view.setUint32(off, formatVersion, true);
    }
    tailBytes = tail;
  } else {
    const tail = loadV10FoundationTemplate("continuousFooting12Tail");
    const view = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
    const o = V10_CONT_FOOTING_12_OFFSETS;

    for (let i = 0; i < o.cantileversAndSteps6x.length; i++) {
      writeEncodedOrPlainF64(tail, view, o.cantileversAndSteps6x[i]!, stepValues[i]!, false);
    }
    writeEncodedOrPlainF64(tail, view, o.heightM, footing.heightM, false);
    writeEncodedOrPlainF64(tail, view, o.bentAngleDeg, bentAngleDeg, false);
    writeEncodedOrPlainF64(tail, view, o.stemWidthM, footing.widthM, false);

    for (const off of o.substreamMagicOffsets) {
      view.setUint32(off, formatVersion, true);
    }

    // Donör "60/60" ve "ST01 60/60" kesit etiketlerini gerçek boyut ve adla değiştir (0 donör sızıntısı)
    const sectionLabel = `${formatCmValue(footing.widthM)}/${formatCmValue(footing.heightM)}`;
    const lbl1Bytes = encodeStrictCp1254NulString(sectionLabel);
    const lbl2Bytes = encodeStrictCp1254NulString(`${footing.name} ${sectionLabel}`);

    tailBytes = concatUint8Arrays([
      tail.subarray(0, o.sectionLabel1),
      lbl1Bytes,
      tail.subarray(o.sectionLabel1 + o.sectionLabel1ByteLen, o.sectionLabel2),
      lbl2Bytes,
      tail.subarray(o.sectionLabel2 + o.sectionLabel2ByteLen),
    ]);
  }

  let rotDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (Math.abs(rotDeg) < 1e-9) rotDeg = 0;

  return buildNativeCommonRecord({
    primitiveType: PRIMITIVE_CONTINUOUS_FOOTING,
    points: [footing.start, footing.end],
    nativeId: symbol.nativeId,
    nativeZ: options.topOffsetM ?? 0,
    width: footing.widthM,
    layerId: CONTINUOUS_FOOTING_LAYER_ID,
    rotation: rotDeg,
    lateralOffset,
    bbox,
    name: footing.name,
    color: NATIVE_ELEMENT_COLORS.continuousFooting,
    encoded,
    deterministicSeed,
    refsList0: [],
    relationsList1: [],
    refsList2: [],
    extraAttributes: tailBytes,
  });
}
