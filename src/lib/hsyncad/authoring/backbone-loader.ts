/**
 * Gömülü Sanitize Omurga Yükleyici ve Bütünlük Doğrulayıcısı (KARAR-D02).
 *
 * - Dış donör dosyası ASLA istemez; `backbones/backbone-v10-data.ts` ve
 *   `backbones/backbone-v11-data.ts` içindeki sıkıştırılmış omurgaları
 *   hem Node.js hem Tarayıcı ortamında izomorfik olarak açar.
 * - Her açılışta SHA-256, taşıyıcı sürümü, kilit baytları, CRC32, sıfır yasak
 *   sızıntı ve sıfır F9 analiz akışı doğrulaması sağlar.
 */

import { unzlibSync } from "three/addons/libs/fflate.module.js";
import {
  getIdeCarrierFormat,
  validateIdeCarrier,
  verifyIdeHeaderChecksum,
  type NativeIdeFormat,
} from "../ide-import/ide-binary-codec";
import { decodeCp1254 } from "../ide-import/cp1254";
import { inflateIdeZlib } from "../ide-import/ide-zlib";
import { BACKBONE_V10_META, BACKBONE_V10_ZLIB_BASE64 } from "./backbones/backbone-v10-data";
import { BACKBONE_V11_META, BACKBONE_V11_ZLIB_BASE64 } from "./backbones/backbone-v11-data";

export type CompileTargetFormat = "ide10" | "ide11";

export interface BackboneLeakEntry {
  rule: string;
  offset: number;
  text: string;
}

export interface BackboneIntegrityReport {
  ok: boolean;
  targetFormat: CompileTargetFormat;
  detectedFormat: NativeIdeFormat | null;
  formatVersion: number | null;
  encodedFlag: number | null;
  byteLength: number;
  sha256: string;
  expectedSha256: string;
  crcValid: boolean;
  lockStudent: number | null;
  lockDemo: number | null;
  f9StreamCount: number;
  forbiddenLeaks: BackboneLeakEntry[];
  errors: string[];
}

export { BACKBONE_V10_META, BACKBONE_V11_META };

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

/** Hem Node.js hem tarayıcıda çalışan senkron FIPS 180-4 SHA-256 (Uint8Array -> hex). */
export function sha256BytesHex(bytes: Uint8Array): string {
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

const B64_LOOKUP = (() => {
  const table = new Int16Array(128).fill(-1);
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  for (let i = 0; i < alphabet.length; i++) {
    table[alphabet.charCodeAt(i)] = i;
  }
  return table;
})();

/** Pure-JS Base64 çözücü (Node Buffer veya tarayıcı atob bağımlılığı gerektirmez). */
export function decodeBase64ToBytes(base64: string): Uint8Array {
  const cleaned = base64.replace(/\s+/g, "");
  const len = cleaned.length;
  if (len % 4 !== 0) {
    throw new Error("Geçersiz Base64 omurga verisi: uzunluk 4'ün katı değil.");
  }
  let padding = 0;
  if (len >= 2) {
    if (cleaned[len - 1] === "=") padding++;
    if (cleaned[len - 2] === "=") padding++;
  }
  const outLen = (len / 4) * 3 - padding;
  const out = new Uint8Array(outLen);
  let outPos = 0;
  for (let i = 0; i < len; i += 4) {
    const c0 = B64_LOOKUP[cleaned.charCodeAt(i)] ?? -1;
    const c1 = B64_LOOKUP[cleaned.charCodeAt(i + 1)] ?? -1;
    const c2 = cleaned[i + 2] === "=" ? 0 : (B64_LOOKUP[cleaned.charCodeAt(i + 2)] ?? -1);
    const c3 = cleaned[i + 3] === "=" ? 0 : (B64_LOOKUP[cleaned.charCodeAt(i + 3)] ?? -1);
    if (c0 < 0 || c1 < 0 || c2 < 0 || c3 < 0) {
      throw new Error(`Geçersiz Base64 karakteri @${i}.`);
    }
    const triple = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;
    if (outPos < outLen) out[outPos++] = (triple >>> 16) & 0xff;
    if (outPos < outLen) out[outPos++] = (triple >>> 8) & 0xff;
    if (outPos < outLen) out[outPos++] = triple & 0xff;
  }
  return out;
}

const FORBIDDEN_LEAK_RULES: ReadonlyArray<{ rule: string; re: RegExp }> = [
  { rule: "USER_DESKTOP_PATH", re: /\\Users\\|\\Desktop\\|Arzu|\bhsyn\b/i },
  { rule: "TEST_MATERIAL", re: /\bC25\b.*\bTEST\b/i },
  { rule: "LEGACY_BROKEN_PATH", re: /ideCAD Statik 8\\|ideCAD Statik 7\\|ideCAD Mimari 6\\|mTemplates\\/i },
  { rule: "PLACEHOLDER_KUNYE", re: /^(Organizasyon|Adress satırı|Ad|Soyad)$/ },
];

export function scanBackboneForbiddenLeaks(bytes: Uint8Array): BackboneLeakEntry[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const leaks: BackboneLeakEntry[] = [];
  for (let i = 88; i + 5 < bytes.length; i++) {
    const slen = view.getUint32(i, true);
    if (slen < 2 || slen > 260 || i + 4 + slen > bytes.length || bytes[i + 3 + slen] !== 0) continue;
    let ok = true;
    for (let j = i + 4; j < i + 3 + slen; j++) {
      const b = bytes[j]!;
      if (b < 32 || b === 127 || b === 255) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    const text = decodeCp1254(bytes.subarray(i + 4, i + 3 + slen));
    for (const check of FORBIDDEN_LEAK_RULES) {
      if (check.re.test(text)) {
        leaks.push({ rule: check.rule, offset: i, text });
      }
    }
    i += 3 + slen;
  }
  return leaks;
}

/** F9 sonuç akışı (düğüm/kabuk) veya beklenmedik dolu alt-akış taraması. */
export function countNonEmptyF9ResultStreams(bytes: Uint8Array): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let count = 0;
  let pos = 88;
  while (pos + 16 <= bytes.length) {
    if (
      bytes[pos + 12] === 0x78 &&
      (bytes[pos + 13] === 0x9c || bytes[pos + 13] === 0xda || bytes[pos + 13] === 0x01)
    ) {
      const magic = view.getUint32(pos, true);
      const compLen = view.getUint32(pos + 4, true);
      const rawLen = view.getUint32(pos + 8, true);
      const end = pos + 12 + compLen;
      if (magic >= 160000 && magic <= 250000 && compLen >= 8 && rawLen >= 1 && end <= bytes.length) {
        try {
          const raw = inflateIdeZlib(bytes.subarray(pos + 12, end), rawLen);
          // Boş yuva (4 veya 16 bayt tamamı sıfır) F9 sonucu sayılmaz.
          const isAllZero = (rawLen === 4 || rawLen === 16) && raw.every((b) => b === 0);
          if (!isAllZero) {
            // F9 düğüm (13564) veya kabuk ((rawLen - 17) % 28 === 0 && rawLen >= 45) veya dolu akış
            if (rawLen === 13564 || (rawLen >= 45 && (rawLen - 17) % 28 === 0)) {
              count++;
            }
          }
          pos = end;
          continue;
        } catch {
          // Geçerli zlib değilse kayarak devam et
        }
      }
    }
    pos++;
  }
  return count;
}

const cachedBackbones: Partial<Record<CompileTargetFormat, Uint8Array>> = {};

/**
 * Gömülü sanitize omurgayı bellekten açar, bütünlüğünü doğrular ve
 * çağırana izole bir kopya (`Uint8Array`) döndürür.
 */
export function loadSanitizedBackbone(target: CompileTargetFormat): Uint8Array {
  let cached = cachedBackbones[target];
  if (!cached) {
    const meta = target === "ide10" ? BACKBONE_V10_META : BACKBONE_V11_META;
    const b64 = target === "ide10" ? BACKBONE_V10_ZLIB_BASE64 : BACKBONE_V11_ZLIB_BASE64;
    const compressed = decodeBase64ToBytes(b64);
    const inflated = unzlibSync(compressed);
    if (inflated.byteLength !== meta.rawByteLength) {
      throw new Error(
        `Gömülü ${target} omurga boyutu uyuşmuyor: beklenen ${meta.rawByteLength}, bulunan ${inflated.byteLength}.`,
      );
    }
    const integrity = verifyBackboneIntegrity(inflated, target);
    if (!integrity.ok) {
      throw new Error(
        `Gömülü ${target} omurgası bütünlük doğrulamasından geçemedi: ${integrity.errors.join(" | ")}`,
      );
    }
    cached = inflated;
    cachedBackbones[target] = cached;
  }
  return new Uint8Array(cached);
}

/**
 * Verilen omurga baytlarının SHA-256, taşıyıcı sürümü, ticari kilit, CRC32,
 * yasak sızıntı (=0) ve F9 sonuç yuvası (=0) kurallarını eksiksiz doğrular.
 */
export function verifyBackboneIntegrity(
  bytes: Uint8Array,
  target: CompileTargetFormat,
): BackboneIntegrityReport {
  const meta = target === "ide10" ? BACKBONE_V10_META : BACKBONE_V11_META;
  const sha256 = sha256BytesHex(bytes);
  const errors: string[] = [];

  if (sha256 !== meta.expectedSha256) {
    errors.push(`SHA-256 uyuşmazlığı: beklenen ${meta.expectedSha256}, hesaplanan ${sha256}.`);
  }

  const crcCheck = verifyIdeHeaderChecksum(bytes);
  if (!crcCheck.valid) {
    errors.push(
      `CRC32 başlık sağlama toplamı geçersiz (kayıtlı 0x${crcCheck.stored.toString(16)}, hesaplanan 0x${crcCheck.computed.toString(16)}).`,
    );
  }

  let detectedFormat: NativeIdeFormat | null = null;
  let formatVersion: number | null = null;
  let encodedFlag: number | null = null;
  let lockStudent: number | null = null;
  let lockDemo: number | null = null;

  try {
    const carrier = validateIdeCarrier(bytes);
    formatVersion = carrier.formatVersion;
    encodedFlag = carrier.encodedFlag;
    detectedFormat = getIdeCarrierFormat(bytes, carrier);

    if (formatVersion !== meta.formatVersion) {
      errors.push(`Beklenen omurga sürümü ${meta.formatVersion}, bulunan ${formatVersion}.`);
    }
    if (encodedFlag !== meta.encodedFlag) {
      errors.push(`Beklenen kodlama bayrağı ${meta.encodedFlag}, bulunan ${encodedFlag}.`);
    }
    if (detectedFormat !== target) {
      errors.push(`Beklenen omurga biçimi ${target}, algılanan ${detectedFormat}.`);
    }

    if (target === "ide11") {
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const previewLenOff = 112 + carrier.projectNameByteLength;
      const previewEnd = previewLenOff + 4 + view.getUint32(previewLenOff, true);
      if (previewEnd + 34 <= bytes.length && view.getUint32(previewEnd + 30, true) === 0x5ce) {
        lockStudent = bytes[previewEnd + 28] ?? null;
        lockDemo = bytes[previewEnd + 29] ?? null;
        if (lockStudent !== 0 || lockDemo !== 0) {
          errors.push(`v11 omurgası deneme/öğrenci kilidi taşıyor (student=${lockStudent}, demo=${lockDemo}).`);
        }
      } else {
        errors.push("v11 omurgasında 0x5ce ticari/kilit işaretçisi bulunamadı.");
      }
    }
  } catch (err) {
    errors.push(`Taşıyıcı doğrulama hatası: ${err instanceof Error ? err.message : String(err)}`);
  }

  const forbiddenLeaks = scanBackboneForbiddenLeaks(bytes);
  if (forbiddenLeaks.length > 0) {
    errors.push(
      `Omurgada ${forbiddenLeaks.length} yasak sızıntı bulundu: ${forbiddenLeaks.map((l) => `${l.rule}:${l.text}`).join(", ")}.`,
    );
  }

  const f9StreamCount = countNonEmptyF9ResultStreams(bytes);
  if (f9StreamCount > 0) {
    errors.push(`Omurga ${f9StreamCount} adet dolu F9 analiz sonuç akışı içeriyor (0 olmalı).`);
  }

  return {
    ok: errors.length === 0,
    targetFormat: target,
    detectedFormat,
    formatVersion,
    encodedFlag,
    byteLength: bytes.byteLength,
    sha256,
    expectedSha256: meta.expectedSha256,
    crcValid: crcCheck.valid,
    lockStudent,
    lockDemo,
    f9StreamCount,
    forbiddenLeaks,
    errors,
  };
}
