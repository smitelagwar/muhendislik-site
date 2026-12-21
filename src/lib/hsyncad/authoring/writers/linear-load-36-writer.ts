/**
 * `10030` Çizgisel Döşeme Yükü (`primitiveType = 36`, `layer = 1`, `183 B` v11 / `167 B` v10)
 * Çift-Format Yazıcısı (`writers/linear-load-36-writer.ts`).
 *
 * Kanıtlı Faz 4 (v11) & Faz 9 (v10) Grameri (`faz4-grammar.json`, `faz9-grammar.json`):
 * - KRİTİK BİRİM KURALI: ikili dosyada `kgf/m` (`tf/m × 1000`) biriminde saklanır!
 *   - `G @ afterColor + 33` (`cid=10030`) = `(deadKnPerM / 9.80665) * 1000`
 *   - `Q @ afterColor + 41` (`cid=10040`) = `(liveKnPerM / 9.80665) * 1000`
 * - Hem v11 (`49 B` Blowfish `lineLoadTail`, `183 B` tam kayıt) hem v10 (`49 B` düz LE `lineLoadTail`,
 *   `167 B` tam kayıt) kendi kanıtlı şablonlarıyla bağımsız derlenir.
 */

import { EXACT_TF_TO_KN } from "../../document-v2";
import type { SemanticLinearLoad10030IR } from "../semantic-ir";
import type { ElementSymbolEntry } from "../symbol-linker";
import {
  V10_LINE_LOAD_TAIL_OFFSETS,
  loadV10SlabTemplate,
} from "../templates/v10-slab-templates";
import {
  V11_LINE_LOAD_TAIL_OFFSETS,
  loadV11SlabTemplate,
} from "../templates/v11-slab-templates";
import {
  NATIVE_ELEMENT_COLORS,
  buildNativeCommonRecord,
  computePointsBbox,
  writeEncodedOrPlainF64,
} from "./common-record";

const PRIMITIVE_LINEAR_LOAD_10030 = 36;
const LINEAR_LOAD_LAYER_ID = 1;

export function buildLinearLoad36Record(
  load: SemanticLinearLoad10030IR,
  symbol: ElementSymbolEntry,
  encoded: boolean,
  deterministicSeed: number,
): Uint8Array {
  const bbox = computePointsBbox([load.start, load.end]);
  const deadKgfPerM = (load.deadKnPerM / EXACT_TF_TO_KN) * 1000;
  const liveKgfPerM = (load.liveKnPerM / EXACT_TF_TO_KN) * 1000;

  const tail = encoded
    ? loadV11SlabTemplate("lineLoadTail")
    : loadV10SlabTemplate("lineLoadTail");
  const offsets = encoded ? V11_LINE_LOAD_TAIL_OFFSETS : V10_LINE_LOAD_TAIL_OFFSETS;
  const view = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
  writeEncodedOrPlainF64(tail, view, offsets.deadKgfPerM, deadKgfPerM, encoded);
  writeEncodedOrPlainF64(tail, view, offsets.liveKgfPerM, liveKgfPerM, encoded);

  return buildNativeCommonRecord({
    primitiveType: PRIMITIVE_LINEAR_LOAD_10030,
    points: [load.start, load.end],
    nativeId: symbol.nativeId,
    nativeZ: 0,
    width: 0,
    layerId: LINEAR_LOAD_LAYER_ID,
    rotation: 0,
    lateralOffset: 0,
    bbox,
    name: "",
    color: NATIVE_ELEMENT_COLORS.lineLoad,
    encoded,
    deterministicSeed,
    refsList0: [],
    relationsList1: [],
    refsList2: [],
    extraAttributes: tail,
  });
}
