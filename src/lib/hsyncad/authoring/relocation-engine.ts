/**
 * Sembolik Yeniden Yerleşim ve CP1254 / Zlib Çerçeve Motoru (`relocation-engine.ts`).
 *
 * - Değişken uzunluklu Türkçe CP1254 dizeleri (`İ, ı, Ş, ş, Ğ, ğ, Ö, ö, Ü, ü, Ç, ç`)
 *   kayıpsız kodlar; CP1254 dışındaki karakterleri sessizce '?' yapmaz, hata fırlatır.
 * - `RelocationEntry` (`owner, field, base, targetSymbol, addend, width, signed, endian`)
 *   bağımlılık grafiğinde döngü tespit ederse `LAYOUT_CYCLE` (`RelocationCycleError`) fırlatır.
 * - `201094` zlib alt-akış çerçevelerini ve bayt splice yamalarını çakışmasız uygular.
 */

import { decodeCp1254 } from "../ide-import/cp1254";
import { encodeCp1254NulString } from "../ide-import/ide-binary-codec";
import { buildIde201094EmptySlotFrame, buildIde201094Frame } from "../ide-import/ide-zlib";

export interface BinarySplice {
  start: number;
  end: number;
  replacement: Uint8Array;
  label?: string;
}

export interface RelocationEntry {
  owner: string;
  field: string;
  base: number;
  targetSymbol: string;
  addend: number;
  width: 1 | 2 | 4 | 8;
  signed: boolean;
  endian: "le" | "be";
}

export class RelocationCycleError extends Error {
  public readonly code = "LAYOUT_CYCLE" as const;
  public readonly cyclePath: string[];

  constructor(cyclePath: string[]) {
    super(`LAYOUT_CYCLE: Sembol yerleşim grafiğinde döngü tespit edildi: ${cyclePath.join(" -> ")}.`);
    this.name = "RelocationCycleError";
    this.cyclePath = cyclePath;
  }
}

export class Cp1254EncodingError extends Error {
  public readonly code = "CP1254_UNMAPPABLE_CHAR" as const;

  constructor(text: string, index: number, char: string) {
    super(
      `CP1254 kodlama hatası: "${text}" dizesindeki '${char}' (U+${char.codePointAt(0)?.toString(16).toUpperCase() ?? "?"}) karakteri konum ${index}'de CP1254 tablosunda temsil edilemiyor; sessiz '?' ikamesi yasaktır.`,
    );
    this.name = "Cp1254EncodingError";
  }
}

/**
 * Türkçe CP1254 dizesini `[u32 slen][CP1254 baytlar][\0]` biçiminde kayıpsız kodlar.
 * Kaynakta '?' olmayan hiçbir karakterin `0x3f` ('?') baytına dönüşmesine izin vermez.
 */
export function encodeStrictCp1254NulString(text: string): Uint8Array {
  const encoded = encodeCp1254NulString(text);
  const payload = encoded.subarray(4, encoded.length - 1);
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (ch === "\0") {
      throw new Cp1254EncodingError(text, i, ch);
    }
    if (payload[i] === 0x3f && ch !== "?") {
      throw new Cp1254EncodingError(text, i, ch);
    }
  }
  const roundtrip = decodeCp1254(payload);
  if (roundtrip !== text) {
    for (let i = 0; i < text.length; i++) {
      if (roundtrip[i] !== text[i]) {
        throw new Cp1254EncodingError(text, i, text[i]!);
      }
    }
    throw new Cp1254EncodingError(text, 0, text[0] ?? "");
  }
  return encoded;
}

/** 201094 zlib çerçevesi (veya boş F9 yuvası) üretici yardımcıları. */
export function buildSubStreamFrame(rawPayload: Uint8Array): Uint8Array {
  return buildIde201094Frame(rawPayload, { level: 6 });
}

export function buildEmptyF9Slot(rawLength: 4 | 16 = 4): Uint8Array {
  return buildIde201094EmptySlotFrame(rawLength);
}

/** Sıralı ve çakışmasız bayt yamalarını tek geçişte uygular; ofset kayma haritası döndürür. */
export function applyRelocatedSplices(
  source: Uint8Array,
  splices: readonly BinarySplice[],
): { bytes: Uint8Array; orderedSplices: BinarySplice[] } {
  const ordered = [...splices].sort((a, b) => a.start - b.start);
  let totalDelta = 0;
  let prevEnd = 0;
  for (const sp of ordered) {
    if (sp.start < 0 || sp.end < sp.start || sp.end > source.byteLength) {
      throw new Error(
        `Geçersiz splice aralığı (${sp.label ?? "anon"}): [${sp.start}, ${sp.end}) / toplam ${source.byteLength}.`,
      );
    }
    if (sp.start < prevEnd) {
      throw new Error(
        `Çakışan splice aralığı (${sp.label ?? "anon"}): başlangıç ${sp.start} < önceki bitiş ${prevEnd}.`,
      );
    }
    totalDelta += sp.replacement.byteLength - (sp.end - sp.start);
    prevEnd = sp.end;
  }

  const out = new Uint8Array(source.byteLength + totalDelta);
  let readPos = 0;
  let writePos = 0;
  for (const sp of ordered) {
    if (sp.start > readPos) {
      out.set(source.subarray(readPos, sp.start), writePos);
      writePos += sp.start - readPos;
    }
    if (sp.replacement.byteLength > 0) {
      out.set(sp.replacement, writePos);
      writePos += sp.replacement.byteLength;
    }
    readPos = sp.end;
  }
  if (readPos < source.byteLength) {
    out.set(source.subarray(readPos), writePos);
  }
  return { bytes: out, orderedSplices: ordered };
}

/** Orijinal ofseti uygulanan splice'lara göre yeni konuma kaydırır. */
export function rebaseOffsetAfterSplices(
  originalOffset: number,
  orderedSplices: readonly BinarySplice[],
): number {
  let delta = 0;
  for (const sp of orderedSplices) {
    if (sp.end <= originalOffset) {
      delta += sp.replacement.byteLength - (sp.end - sp.start);
    } else if (sp.start < originalOffset && originalOffset < sp.end) {
      // Ofset bir splice'ın içindeyse başlangıca hizala
      return sp.start + delta;
    } else {
      break;
    }
  }
  return originalOffset + delta;
}

/**
 * Sembolik ofset ve bağımlılık yeniden yerleşim motoru.
 * Döngü algılandığında `LAYOUT_CYCLE` fırlatır; aksi halde topolojik sırada
 * tüm `RelocationEntry` kayıtlarını hedef tampona yazar.
 */
export class RelocationEngine {
  private readonly symbols = new Map<string, number>();
  private readonly relocations: RelocationEntry[] = [];

  defineSymbol(name: string, offset: number): void {
    this.symbols.set(name, offset);
  }

  getSymbol(name: string): number | undefined {
    return this.symbols.get(name);
  }

  addRelocation(entry: RelocationEntry): void {
    this.relocations.push(entry);
  }

  /** Bağımlılık grafiğinde (owner -> targetSymbol) döngü denetimi (3-renkli DFS). */
  detectCycles(): void {
    const adj = new Map<string, string[]>();
    for (const rel of this.relocations) {
      const list = adj.get(rel.owner) ?? [];
      list.push(rel.targetSymbol);
      adj.set(rel.owner, list);
    }

    const state = new Map<string, 0 | 1 | 2>(); // 0=unvisited, 1=visiting, 2=done
    const stack: string[] = [];

    const dfs = (node: string): void => {
      state.set(node, 1);
      stack.push(node);
      for (const next of adj.get(node) ?? []) {
        const nextState = state.get(next) ?? 0;
        if (nextState === 1) {
          const cycleStart = stack.indexOf(next);
          throw new RelocationCycleError([...stack.slice(cycleStart), next]);
        }
        if (nextState === 0) {
          dfs(next);
        }
      }
      stack.pop();
      state.set(node, 2);
    };

    for (const node of adj.keys()) {
      if ((state.get(node) ?? 0) === 0) {
        dfs(node);
      }
    }
  }

  /** Tüm yeniden yerleşimleri döngü denetimi sonrası hedef tampona yazar. */
  resolveAll(target: Uint8Array, orderedSplices: readonly BinarySplice[] = []): void {
    this.detectCycles();
    const view = new DataView(target.buffer, target.byteOffset, target.byteLength);

    for (const rel of this.relocations) {
      const targetBase = this.symbols.get(rel.targetSymbol);
      if (targetBase === undefined) {
        throw new Error(
          `Çözümlenemeyen yeniden yerleşim sembolü: "${rel.targetSymbol}" (sahip: ${rel.owner}.${rel.field}).`,
        );
      }
      const rebasedPatchAt = rebaseOffsetAfterSplices(rel.base, orderedSplices);
      const rebasedTarget = rebaseOffsetAfterSplices(targetBase, orderedSplices);
      const value = rebasedTarget + rel.addend;
      const le = rel.endian === "le";

      if (rebasedPatchAt < 0 || rebasedPatchAt + rel.width > target.byteLength) {
        throw new Error(
          `Yeniden yerleşim yazım konumu sınır dışı: ${rel.owner}.${rel.field} @${rebasedPatchAt} (genişlik ${rel.width}).`,
        );
      }

      if (rel.width === 1) {
        if (rel.signed) view.setInt8(rebasedPatchAt, value);
        else view.setUint8(rebasedPatchAt, value);
      } else if (rel.width === 2) {
        if (rel.signed) view.setInt16(rebasedPatchAt, value, le);
        else view.setUint16(rebasedPatchAt, value, le);
      } else if (rel.width === 4) {
        if (rel.signed) view.setInt32(rebasedPatchAt, value, le);
        else view.setUint32(rebasedPatchAt, value, le);
      } else {
        if (rel.signed) view.setBigInt64(rebasedPatchAt, BigInt(Math.trunc(value)), le);
        else view.setBigUint64(rebasedPatchAt, BigInt(Math.trunc(value)), le);
      }
    }
  }
}
