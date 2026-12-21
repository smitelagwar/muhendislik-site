/**
 * Temel Bağ Kirişi (`IDE_TIE_BEAM_ENTITY`, `primitiveType = 15`, `layer = 103`)
 * v11 (`211280` / `211220`) İkili Yazıcısı (`writers/tie-beam-15-writer.ts`).
 *
 * Kanıtlı Faz 5 Grameri (`FAZ5-TEMEL-MERDIVEN-GRAMER.md` §3.3 & `faz5-grammar.json`):
 * - `r0=0` sentez kayıt uzunluğu (`BK01` 4 karakter ad): **`2067 B`** (`138 B` başlık + `1929 B` `afterColor`).
 * - Header: `prim=15, ptCount=2, layerId=103, widthRaw = 3 × b, nativeZ = 2 × kot`.
 * - Body (`afterColor`, `1929 B`):
 *   - `heightM @262` (`relNameEnd +266`, `cid=10170`)
 *   - 3 adet boş 15 B stored-block alt-akış magic (`@829, 888, 947`) -> `formatVersion`.
 * - **DÜRÜST v10 KAPISI:** `.ide10 (201091)` korpusunda `prim=15` şablonu kanıtlanmadığından
 *   `encoded=false` çağrısı kesin `UNVERIFIED_V10_TIE_BEAM` hatası fırlatır!
 */

import type { TieBeamFoundationV2 } from "../../document-v2";
import type { ElementSymbolEntry } from "../symbol-linker";
import {
  V11_TIE_BEAM_15_OFFSETS,
  loadV11FoundationStairTemplate,
} from "../templates/v11-foundation-stair-templates";
import {
  NATIVE_ELEMENT_COLORS,
  buildNativeCommonRecord,
  computeLineFootprint,
  computePointsBbox,
  writeEncodedOrPlainF64,
} from "./common-record";

const PRIMITIVE_TIE_BEAM = 15;
const TIE_BEAM_LAYER_ID = 103;

export interface BuildTieBeam15Options {
  /** Yanal kaçıklık [m] (varsayılan `tieBeam.bM / 2`). */
  lateralOffsetM?: number;
}

export function buildTieBeam15Record(
  tieBeam: TieBeamFoundationV2,
  symbol: ElementSymbolEntry,
  encoded: boolean,
  formatVersion: number,
  deterministicSeed: number,
  options: BuildTieBeam15Options = {},
): Uint8Array {
  if (!encoded) {
    throw new Error(
      "UNVERIFIED_V10_TIE_BEAM: Temel bağ kirişi (prim=15) .ide10 (201091) ikili şablonu kanıtlanmadığından v11 baytları v10'a kopyalanamaz.",
    );
  }

  const dx = tieBeam.end.x - tieBeam.start.x;
  const dy = tieBeam.end.y - tieBeam.start.y;
  const len = Math.hypot(dx, dy);
  if (!Number.isFinite(len) || len < 1e-4) {
    throw new Error(`Bağ kirişi ("${tieBeam.name}") uzunluğu geçersiz (${len} m).`);
  }
  if (!Number.isFinite(tieBeam.bM) || tieBeam.bM <= 0 || tieBeam.bM > 10) {
    throw new Error(`Bağ kirişi ("${tieBeam.name}") genişliği geçersiz (${tieBeam.bM} m).`);
  }
  if (!Number.isFinite(tieBeam.hM) || tieBeam.hM <= 0 || tieBeam.hM > 10) {
    throw new Error(`Bağ kirişi ("${tieBeam.name}") yüksekliği geçersiz (${tieBeam.hM} m).`);
  }

  const lateralOffset = options.lateralOffsetM ?? tieBeam.bM * 0.5;
  const bbox = computePointsBbox(
    computeLineFootprint(tieBeam.start, tieBeam.end, tieBeam.bM, lateralOffset),
  );

  const tail = loadV11FoundationStairTemplate("tieBeam15Tail");
  const view = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
  const o = V11_TIE_BEAM_15_OFFSETS;

  writeEncodedOrPlainF64(tail, view, o.heightM, tieBeam.hM, true);
  for (const off of o.substreamMagicOffsets) {
    view.setUint32(off, formatVersion, true);
  }

  let rotDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (Math.abs(rotDeg) < 1e-9) rotDeg = 0;

  return buildNativeCommonRecord({
    primitiveType: PRIMITIVE_TIE_BEAM,
    points: [tieBeam.start, tieBeam.end],
    nativeId: symbol.nativeId,
    nativeZ: tieBeam.topOffsetM,
    width: tieBeam.bM,
    layerId: TIE_BEAM_LAYER_ID,
    rotation: rotDeg,
    lateralOffset,
    bbox,
    name: tieBeam.name,
    color: NATIVE_ELEMENT_COLORS.tieBeam,
    encoded: true,
    deterministicSeed,
    refsList0: [],
    relationsList1: [],
    refsList2: [],
    extraAttributes: tail,
  });
}
