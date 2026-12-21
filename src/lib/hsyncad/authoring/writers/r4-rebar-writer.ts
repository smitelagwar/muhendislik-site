/**
 * Tam `R4` Donatı Yazıcısı — `.ide10 (201091)` & `.ide11 (211280)` (`writers/r4-rebar-writer.ts`).
 *
 * Kanıtlı Bayt Ofsetleri (`ide10-r4-rebar.ts` & `ide-r1-r5.ts`):
 * 1. Kiriş donatısı (hem v10 hem v11 %100 KANITLI):
 *    - v10 (`beamPost`, `encoded=false`) @`662` (`afterLastSubstream + 341`, 92 B):
 *      `buildIde10BeamRebarRecord` düzeni (`topDia, topCount, 0, 0, 1, bottomDia, bottomCount, 1, at32, 0×12, at56, 0×12, stDia, sp0, sp1`).
 *    - v11 (`beamPost`, `encoded=true`) @`678` (`afterLastSubstream + 345`, 164 B):
 *      `ide-r1-r5.ts` L511-545 düzeni (`u32=1, BF(topDiaM), u32 topCount, u32=1, ..., u32=1, BF(botDiaM), u32 botCount, ..., u32=1, BF(stDiaM), BF(sp0M), BF(sp1M)`).
 * 2. Kolon donatısı (hem v10 hem v11 %100 KANITLI):
 *    - v10 (`encoded=false`): `colRectTail @1098` & `colCirclePost @233` (`afterLastSubstream + 89`, 36 B = `9 × i32`,
 *      `ide-r1-r5.ts` L590-622 KANIT: `[barDia, majorCount, barDia, minorCount, stDia, sp0, stDia, sp1, sp2]`).
 *    - v11 (`encoded=true`, `faz9-grammar.json` `A2_3_v11ColumnR4` canlı kanıtlı):
 *      - `afterColor + 2`: `u8 dsLockFlag` (`0x00` kilitsiz, `0x02` DS kilitli)
 *      - `afterLastSubstream` (`colRectTail @1025`, `colCirclePost @152`):
 *        `+85 i32=-1`, `+89 u32=1`, `+93 f64_bf majorDiaM`, `+101 u32 majorCount`,
 *        `+105 u32=1`, `+109 f64_bf minorDiaM`, `+117 u32 minorCount`,
 *        `+121 u32=1`, `+125 f64_bf stirrupDiaM`, `+133..+157 4×f64_bf` aralıklar,
 *        `+165..+173 3×u32` enine kol/çiroz, `+177 f64_bf crosstieDiaM`.
 * 3. Perde & Radye donatısı (Faz 3/5 tüketimi için hazır, hem v10 hem v11 KANITLI düzen):
 *    - v10: `buildIde10WallRebarRecord` (40 B) ve `buildIde10RaftRebarRecord` (16 B).
 *    - v11: `ide-r1-r5.ts` L436-508 Blowfish metre + `u32=1` düzeni (perde 92 B, radye 40 B).
 * 4. Proje Geneli 16-Sekme Donatı Havuzu (`RebarPoolV2`):
 *    - v11 (`211280`): `faz9-grammar.json` `A2_2_r4SixteenTabRebarPool` canlı kanıtlı 58 adet
 *      değişken uzunluklu `RebarColumnList` (`[u32 count] + count × RebarBarEntry`) akışına yazılır.
 *    - v10 (`201091`): `beam` ve `column` eleman kayıtlarına uygulanır; 16-sekme sabit `u8` matrisi
 *      v11 baytlarından kopyalanmaz (`obligation-guard.ts` dürüst kapılıdır).
 */

import type { RebarPoolTabKey } from "../../document-v2";
import { decodeCp1254, encodeCp1254 } from "../../ide-import/cp1254";
import {
  buildIde10BeamRebarRecord,
  buildIde10RaftRebarRecord,
  buildIde10WallRebarRecord,
  type Ide10RaftRebarInput,
  type Ide10WallRebarInput,
} from "../../ide-import/ide10-r4-rebar";
import { decodeIdeNumericBlock } from "../../ide-import/numeric-codec";
import type { BinarySplice } from "../relocation-engine";
import type { SemanticRebarPoolTabIR } from "../semantic-ir";
import { concatUint8Arrays, writeEncodedOrPlainF64 } from "./common-record";

/** v10 `beamPost` içinde `buildIde10BeamRebarRecord` (92 B) başlangıç ofseti (`afterLastSubstream + 341`). */
export const V10_BEAM_POST_REBAR_OFFSET = 662;

/** v11 `beamPost` içinde Blowfish kiriş donatı bloğu (164 B) başlangıç ofseti (`afterLastSubstream + 345`). */
export const V11_BEAM_POST_REBAR_OFFSET = 678;

/** v10 `colRectTail` içinde 36 B kolon donatı bloğu başlangıç ofseti (`afterLastSubstream + 89`). */
export const V10_COL_RECT_TAIL_REBAR_OFFSET = 1098;

/** v10 `colCirclePost` içinde 36 B kolon donatı bloğu başlangıç ofseti (`afterLastSubstream + 89`). */
export const V10_COL_CIRCLE_POST_REBAR_OFFSET = 233;

/** v11 `colRectTail` içinde 3. alt-akış bitiş ofseti (`998 + 12 + 15 = 1025`). */
export const V11_COL_RECT_TAIL_AFTER_LAST_SUB = 1025;

/** v11 `colCirclePost` içinde 3. alt-akış bitiş ofseti (`125 + 12 + 15 = 152`). */
export const V11_COL_CIRCLE_POST_AFTER_LAST_SUB = 152;

const ALLOWED_REBAR_DIAS = new Set([6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 25, 26, 28, 30, 32, 36, 40, 50]);
const ALLOWED_STIRRUP_DIAS = new Set([6, 8, 10, 12, 14, 16]);

export interface ResolvedBeamRebarSpec {
  topDiaMm: number;
  topCount: number;
  bottomDiaMm: number;
  bottomCount: number;
  stirrupDiaMm: number;
  stirrupSpacingCm: [number, number];
}

export interface ResolvedColumnRebarSpec {
  barDiaMm: number;
  majorCount: number;
  minorCount: number;
  stirrupDiaMm: number;
  stirrupSpacingCm: [number, number, number];
}

function clampInt(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function pickMainDiameter(allowed: readonly number[] | null, fallbackMm: number): number {
  if (!allowed || allowed.length === 0) return fallbackMm;
  const valid = allowed.filter((d) => ALLOWED_REBAR_DIAS.has(d)).sort((a, b) => a - b);
  if (valid.length === 0) return fallbackMm;
  // ADR-057: 14 mm mevcutsa birincil boyuna çap olarak tercih edilir; aksi halde en küçük geçerli çap seçilir.
  if (valid.includes(fallbackMm)) return fallbackMm;
  return valid[0]!;
}

function pickStirrupDiameter(preferred: number | null, fallbackMm: number): number {
  if (preferred !== null && ALLOWED_STIRRUP_DIAS.has(preferred)) {
    return preferred;
  }
  return fallbackMm;
}

/** `RebarPoolV2.tabs.beam` havuzundan kiriş donatı düzenini çözer. */
export function resolveBeamRebarFromPool(
  beamTab: SemanticRebarPoolTabIR | undefined,
): ResolvedBeamRebarSpec {
  const mainDia = pickMainDiameter(beamTab?.allowedDiametersMm ?? null, 14);
  const stirrupDia = pickStirrupDiameter(beamTab?.preferredStirrupDiaMm ?? null, 8);
  const maxSpCm =
    beamTab?.maxSpacingM !== null && beamTab?.maxSpacingM !== undefined && beamTab.maxSpacingM > 0
      ? clampInt(beamTab.maxSpacingM * 100, 5, 40)
      : 20;
  const tightSpCm = clampInt(Math.min(10, Math.floor(maxSpCm / 2)), 4, maxSpCm);

  return {
    topDiaMm: mainDia,
    topCount: 2,
    bottomDiaMm: mainDia,
    bottomCount: 2,
    stirrupDiaMm: stirrupDia,
    stirrupSpacingCm: [maxSpCm, tightSpCm],
  };
}

/** `RebarPoolV2.tabs.column` havuzundan kolon donatı düzenini çözer. */
export function resolveColumnRebarFromPool(
  columnTab: SemanticRebarPoolTabIR | undefined,
): ResolvedColumnRebarSpec {
  const barDia = pickMainDiameter(columnTab?.allowedDiametersMm ?? null, 14);
  const stirrupDia = pickStirrupDiameter(columnTab?.preferredStirrupDiaMm ?? null, 8);
  const midSpCm =
    columnTab?.maxSpacingM !== null && columnTab?.maxSpacingM !== undefined && columnTab.maxSpacingM > 0
      ? clampInt(columnTab.maxSpacingM * 100, 5, 40)
      : 15;
  const tightSpCm = clampInt(Math.min(10, Math.floor((midSpCm * 2) / 3)), 4, midSpCm);

  return {
    barDiaMm: barDia,
    majorCount: 6,
    minorCount: 4,
    stirrupDiaMm: stirrupDia,
    stirrupSpacingCm: [midSpCm, tightSpCm, tightSpCm],
  };
}

/**
 * Kiriş `beamPost` kuyruğundaki kanıtlı R4 donatı yuvasını hem v10 (`@662`) hem v11 (`@678`) için yazar.
 */
export function patchBeamRebarInPost(
  post: Uint8Array,
  rebar: ResolvedBeamRebarSpec,
  encoded: boolean,
): void {
  const view = new DataView(post.buffer, post.byteOffset, post.byteLength);

  if (!encoded) {
    const base = V10_BEAM_POST_REBAR_OFFSET;
    if (base + 92 > post.byteLength) {
      throw new Error(`v10 beamPost R4 ofseti sınır dışı (@${base}).`);
    }
    const at32 = new Uint8Array(post.subarray(base + 32, base + 44));
    const at56 = new Uint8Array(post.subarray(base + 56, base + 68));
    const rec = buildIde10BeamRebarRecord({
      topDiaMm: rebar.topDiaMm,
      topCount: rebar.topCount,
      bottomDiaMm: rebar.bottomDiaMm,
      bottomCount: rebar.bottomCount,
      stirrupDiaMm: rebar.stirrupDiaMm,
      stirrupSpacingCm: [rebar.stirrupSpacingCm[0], rebar.stirrupSpacingCm[1]],
      intermediates: { at32, at56 },
    });
    // Okuyucu koşulu: p-4 ve p-8 sıfır
    view.setInt32(base - 8, 0, true);
    view.setInt32(base - 4, 0, true);
    post.set(rec, base);
    return;
  }

  // v11 (`encoded=true`): `ide-r1-r5.ts` L511-545 kanıtlı Blowfish metre + u32 düzeni
  const base = V11_BEAM_POST_REBAR_OFFSET;
  if (base + 164 > post.byteLength) {
    throw new Error(`v11 beamPost R4 ofseti sınır dışı (@${base}).`);
  }
  view.setUint32(base + 0, 1, true);
  writeEncodedOrPlainF64(post, view, base + 4, rebar.topDiaMm / 1000, true);
  view.setUint32(base + 12, rebar.topCount, true);
  view.setUint32(base + 16, 1, true);
  view.setUint32(base + 36, 1, true);
  writeEncodedOrPlainF64(post, view, base + 40, rebar.bottomDiaMm / 1000, true);
  view.setUint32(base + 48, rebar.bottomCount, true);
  view.setUint32(base + 136, 1, true);
  writeEncodedOrPlainF64(post, view, base + 140, rebar.stirrupDiaMm / 1000, true);
  writeEncodedOrPlainF64(post, view, base + 148, rebar.stirrupSpacingCm[0] / 100, true);
  writeEncodedOrPlainF64(post, view, base + 156, rebar.stirrupSpacingCm[1] / 100, true);
}

/**
 * v10 (`encoded=false`) kolon kuyruğundaki kanıtlı 36 B (`9 × i32`) R4 donatı yuvasını yazar.
 * Dikdörtgen kolon: `colRectTail @1098`; Dairesel/poligon kolon: `colCirclePost @233`.
 */
export function patchV10ColumnRebarInTail(
  tail: Uint8Array,
  offset: number,
  rebar: ResolvedColumnRebarSpec,
): void {
  if (offset + 36 > tail.byteLength) {
    throw new Error(`v10 kolon R4 ofseti sınır dışı (@${offset}).`);
  }
  const view = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
  view.setInt32(offset + 0, rebar.barDiaMm, true);
  view.setInt32(offset + 4, rebar.majorCount, true);
  view.setInt32(offset + 8, rebar.barDiaMm, true);
  view.setInt32(offset + 12, rebar.minorCount, true);
  view.setInt32(offset + 16, rebar.stirrupDiaMm, true);
  view.setInt32(offset + 20, rebar.stirrupSpacingCm[0], true);
  view.setInt32(offset + 24, rebar.stirrupDiaMm, true);
  view.setInt32(offset + 28, rebar.stirrupSpacingCm[1], true);
  view.setInt32(offset + 32, rebar.stirrupSpacingCm[2], true);
}

/**
 * v11 (`encoded=true`) kolon kuyruğundaki canlı kanıtlı R4 donatı ofsetlerini yazar
 * (`faz9-grammar.json` `A2_3_v11ColumnR4`, hem dikdörtgen `colRectTail` hem dairesel/poligon `colCirclePost`).
 */
export function patchV11ColumnRebarInTail(
  buf: Uint8Array,
  afterLastSubstream: number,
  rebar: ResolvedColumnRebarSpec,
  isCircle: boolean,
): void {
  if (afterLastSubstream + 185 > buf.byteLength) {
    throw new Error(`v11 kolon R4 ofseti sınır dışı (afterLastSub=@${afterLastSubstream}).`);
  }
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const base = afterLastSubstream;

  view.setInt32(base + 85, -1, true);
  view.setUint32(base + 89, 1, true); // majorBarType (SI)
  writeEncodedOrPlainF64(buf, view, base + 93, rebar.barDiaMm / 1000, true);
  view.setUint32(base + 101, rebar.majorCount, true);

  view.setUint32(base + 105, 1, true); // minorBarType (SI)
  writeEncodedOrPlainF64(buf, view, base + 109, isCircle ? 0 : rebar.barDiaMm / 1000, true);
  view.setUint32(base + 117, isCircle ? 0 : rebar.minorCount, true);

  view.setUint32(base + 121, 1, true); // stirrupBarType (SI)
  writeEncodedOrPlainF64(buf, view, base + 125, rebar.stirrupDiaMm / 1000, true);
  writeEncodedOrPlainF64(buf, view, base + 133, rebar.stirrupSpacingCm[0] / 100, true);
  writeEncodedOrPlainF64(buf, view, base + 141, rebar.stirrupSpacingCm[1] / 100, true);
  writeEncodedOrPlainF64(buf, view, base + 149, rebar.stirrupSpacingCm[2] / 100, true);
  writeEncodedOrPlainF64(buf, view, base + 157, rebar.stirrupSpacingCm[2] / 100, true);

  // Enine kol/çiroz adetleri (+165/+169/+173): sıfırsa makul pozitif varsayılanı koru
  if (view.getUint32(base + 165, true) === 0) view.setUint32(base + 165, 2, true);
  if (view.getUint32(base + 169, true) === 0) view.setUint32(base + 169, 1, true);
  if (view.getUint32(base + 173, true) === 0) view.setUint32(base + 173, 2, true);
  writeEncodedOrPlainF64(buf, view, base + 177, rebar.stirrupDiaMm / 1000, true);
}

/**
 * Tek bir `v11` `RebarColumnList` ikili kaydını kodlar (`faz9-grammar.json` `A2_2_r4SixteenTabRebarPool`):
 * `[u32 count] + count × ([u32 1][f64_bf diameterM][u8 0x00][u32 nameLen][ASCII String(diaMm)\0])`
 */
export function buildV11RebarColumnListBytes(diametersMm: readonly number[]): Uint8Array {
  const uniqueSorted = [...new Set(diametersMm.filter((d) => Number.isFinite(d) && ALLOWED_REBAR_DIAS.has(Math.round(d))).map((d) => Math.round(d)))].sort(
    (a, b) => a - b,
  );
  if (uniqueSorted.length === 0) {
    throw new Error("v11 RebarColumnList en az bir geçerli donatı çapı gerektirir.");
  }
  const chunks: Uint8Array[] = [];
  const countBuf = new Uint8Array(4);
  new DataView(countBuf.buffer).setUint32(0, uniqueSorted.length, true);
  chunks.push(countBuf);

  for (const diaMm of uniqueSorted) {
    const labelBytes = encodeCp1254(`${diaMm}\0`);
    const entry = new Uint8Array(17 + labelBytes.byteLength);
    const ev = new DataView(entry.buffer);
    ev.setUint32(0, 1, true); // barType = 1 (SI)
    writeEncodedOrPlainF64(entry, ev, 4, diaMm / 1000, true);
    entry[12] = 0x00;
    ev.setUint32(13, labelBytes.byteLength, true);
    entry.set(labelBytes, 17);
    chunks.push(entry);
  }
  return concatUint8Arrays(chunks);
}

export interface V11RebarColumnListSpan {
  index: number;
  start: number;
  end: number;
  diametersMm: number[];
}

/** `v11` omurgasındaki 58 adet değişken uzunluklu `RebarColumnList` aralığını tarar. */
export function scanV11RebarColumnListsInBuffer(
  bytes: Uint8Array,
  startOff: number,
  endOff: number,
): V11RebarColumnListSpan[] {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const limit = Math.min(bytes.byteLength, endOff);

  const tryReadEntry = (off: number): { diaMm: number; nextOff: number } | null => {
    if (off + 19 > limit) return null;
    if (dv.getUint32(off, true) !== 1 || bytes[off + 12] !== 0) return null;
    const dec = decodeIdeNumericBlock(dv, off + 4);
    const diaM = new DataView(dec.buffer).getFloat64(0, true);
    if (!Number.isFinite(diaM) || diaM < 0.005 || diaM > 0.06) return null;
    const diaMm = Math.round(diaM * 1000);
    if (Math.abs(diaM * 1000 - diaMm) > 1e-5 || !ALLOWED_REBAR_DIAS.has(diaMm)) return null;
    const slen = dv.getUint32(off + 13, true);
    if (slen < 2 || slen > 6 || off + 17 + slen > limit || bytes[off + 16 + slen] !== 0) return null;
    const label = decodeCp1254(bytes.subarray(off + 17, off + 16 + slen));
    if (label !== String(diaMm)) return null;
    return { diaMm, nextOff: off + 17 + slen };
  };

  const out: V11RebarColumnListSpan[] = [];
  let p = Math.max(88, startOff);
  while (p + 23 <= limit) {
    const cnt = dv.getUint32(p, true);
    if (cnt >= 1 && cnt <= 24) {
      let cur = p + 4;
      const dias: number[] = [];
      let ok = true;
      for (let k = 0; k < cnt; k++) {
        const ent = tryReadEntry(cur);
        if (!ent) {
          ok = false;
          break;
        }
        dias.push(ent.diaMm);
        cur = ent.nextOff;
      }
      if (ok) {
        out.push({ index: out.length, start: p, end: cur, diametersMm: dias });
        p = cur;
        continue;
      }
    }
    p++;
  }
  return out;
}

interface V11RebarTabListMapping {
  readonly mainLists: readonly number[];
  readonly stirrupLists: readonly number[];
}

/**
 * `document-v2` `RebarPoolTabKey` -> `faz9-grammar.json` `v11` 58 `RebarColumnList` indeks eşlemesi.
 * (İstinat Duvarı `#50..#54` + Kuyu Temel `#55..#57` omurga taramasıyla doğrulanmıştır.)
 */
const V11_REBAR_POOL_TAB_LIST_MAP: Partial<Record<RebarPoolTabKey, V11RebarTabListMapping>> = {
  beam: { mainLists: [0, 1, 2, 3, 5], stirrupLists: [4, 6] },
  couplingBeam: { mainLists: [5], stirrupLists: [6] },
  tieBeam: { mainLists: [7, 8, 9, 10], stirrupLists: [11] },
  slab: { mainLists: [12, 13, 14, 15], stirrupLists: [] },
  ribbedSlab: { mainLists: [16, 17, 18, 19, 21], stirrupLists: [20] },
  waffleSlab: { mainLists: [16, 17, 18, 19, 21], stirrupLists: [20] },
  raft: { mainLists: [22, 23, 24, 25], stirrupLists: [] },
  column: { mainLists: [26, 27], stirrupLists: [28] },
  shearWall: { mainLists: [29, 30, 31, 34], stirrupLists: [32, 33, 35] },
  continuousFoundation: { mainLists: [36, 37, 38, 39, 40, 42], stirrupLists: [41] },
  isolatedFoundation: { mainLists: [43], stirrupLists: [] },
  stair: { mainLists: [44, 45, 46], stirrupLists: [] },
  pile: { mainLists: [48], stirrupLists: [49] },
  retainingWall: { mainLists: [50, 52, 53, 54], stirrupLists: [51] },
};

/**
 * `v11` (`211280`/`211220`) omurgasındaki 58 `RebarColumnList` akışını kullanıcı tarafından
 * özelleştirilen 16-sekme donatı havuzu (`RebarPoolV2`) değerleriyle günceller (`BinarySplice[]`).
 */
export function patchV11RebarPool16Tabs(
  work: Uint8Array,
  firstFloorOffset: number,
  rebarPool: Readonly<Record<RebarPoolTabKey, SemanticRebarPoolTabIR>>,
): BinarySplice[] {
  const anyCustomized = Object.values(rebarPool).some((t) => t?.isUserCustomized);
  if (!anyCustomized) return [];

  const lists = scanV11RebarColumnListsInBuffer(work, 60_000, firstFloorOffset);
  if (lists.length < 58) {
    throw new Error(
      `v11 omurgada 58 RebarColumnList akışı bulunamadı (bulunan: ${lists.length}).`,
    );
  }

  const desiredByListIndex = new Map<number, number[]>();
  const applyTab = (tabKey: RebarPoolTabKey): void => {
    const tab = rebarPool[tabKey];
    if (!tab || !tab.isUserCustomized) return;
    const mapping = V11_REBAR_POOL_TAB_LIST_MAP[tabKey];
    if (!mapping) return;

    const mainDias =
      tab.allowedDiametersMm && tab.allowedDiametersMm.length > 0
        ? tab.allowedDiametersMm.filter((d) => ALLOWED_REBAR_DIAS.has(Math.round(d))).map((d) => Math.round(d))
        : null;
    if (mainDias && mainDias.length > 0) {
      for (const idx of mapping.mainLists) {
        desiredByListIndex.set(idx, mainDias);
      }
    }

    if (mapping.stirrupLists.length > 0) {
      if (tab.preferredStirrupDiaMm !== null && ALLOWED_STIRRUP_DIAS.has(Math.round(tab.preferredStirrupDiaMm))) {
        const stDia = Math.round(tab.preferredStirrupDiaMm);
        for (const idx of mapping.stirrupLists) {
          desiredByListIndex.set(idx, [stDia]);
        }
      } else if (mainDias && mainDias.length > 0) {
        const stirrupSubset = mainDias.filter((d) => ALLOWED_STIRRUP_DIAS.has(d));
        if (stirrupSubset.length > 0) {
          for (const idx of mapping.stirrupLists) {
            desiredByListIndex.set(idx, stirrupSubset);
          }
        }
      }
    }
  };

  // Sabit öncelik sırası (waffleSlab -> ribbedSlab, beam -> couplingBeam)
  const orderedKeys: RebarPoolTabKey[] = [
    "beam",
    "couplingBeam",
    "tieBeam",
    "slab",
    "waffleSlab",
    "ribbedSlab",
    "raft",
    "column",
    "shearWall",
    "continuousFoundation",
    "isolatedFoundation",
    "stair",
    "pile",
    "retainingWall",
  ];
  for (const key of orderedKeys) {
    applyTab(key);
  }

  const splices: BinarySplice[] = [];
  for (const [listIdx, dias] of desiredByListIndex.entries()) {
    const span = lists[listIdx];
    if (!span) continue;
    splices.push({
      start: span.start,
      end: span.end,
      replacement: buildV11RebarColumnListBytes(dias),
      label: `r4.rebarPool.list[${listIdx}]`,
    });
  }
  return splices;
}

/**
 * Perde R4 donatı kuyruğu üreticisi (v10: 40 B `ide10-r4-rebar.ts`; v11: 92 B `ide-r1-r5.ts` L470-506 KANIT).
 */
export function buildWallRebarRecord(input: Ide10WallRebarInput, encoded: boolean): Uint8Array {
  if (!encoded) {
    return buildIde10WallRebarRecord(input);
  }
  const out = new Uint8Array(92);
  const view = new DataView(out.buffer);
  writeEncodedOrPlainF64(out, view, 0, input.webSpacingCm / 100, true);
  view.setUint32(8, 1, true);
  writeEncodedOrPlainF64(out, view, 12, input.webDiaMm / 1000, true);
  view.setUint32(20, 1, true);
  writeEncodedOrPlainF64(out, view, 24, input.headDiaMm / 1000, true);
  view.setUint32(32, input.headCount, true);
  view.setUint32(36, 1, true);
  writeEncodedOrPlainF64(out, view, 40, input.headDiaMm / 1000, true);
  view.setUint32(48, input.headCount, true);
  writeEncodedOrPlainF64(out, view, 52, input.headStirrupSpacingCm / 100, true);
  view.setUint32(60, 1, true);
  writeEncodedOrPlainF64(out, view, 64, input.headStirrupDiaMm / 1000, true);
  writeEncodedOrPlainF64(out, view, 72, input.webStirrupSpacingCm / 100, true);
  view.setUint32(80, 1, true);
  writeEncodedOrPlainF64(out, view, 84, input.webStirrupDiaMm / 1000, true);
  return out;
}

/**
 * Radye R4 donatı kuyruğu üreticisi (v10: 16 B `ide10-r4-rebar.ts`; v11: 40 B `ide-r1-r5.ts` L436-458 KANIT).
 */
export function buildRaftRebarRecord(input: Ide10RaftRebarInput, encoded: boolean): Uint8Array {
  if (!encoded) {
    return buildIde10RaftRebarRecord(input);
  }
  const out = new Uint8Array(40);
  const view = new DataView(out.buffer);
  writeEncodedOrPlainF64(out, view, 0, input.d1SpacingCm / 100, true);
  view.setUint32(8, 1, true);
  writeEncodedOrPlainF64(out, view, 12, input.d1DiaMm / 1000, true);
  writeEncodedOrPlainF64(out, view, 20, input.d2SpacingCm / 100, true);
  view.setUint32(28, 1, true);
  writeEncodedOrPlainF64(out, view, 32, input.d2DiaMm / 1000, true);
  return out;
}
