// Minimal sütun-öncelikli 4x4 matris ve sRGB->linear renk yardımcıları (three.js eşdeğeri)

export function createMat4(): Float32Array {
  const out = new Float32Array(16);
  out[0] = 1;
  out[5] = 1;
  out[10] = 1;
  out[15] = 1;
  return out;
}

export function perspectiveMat4(
  out: Float32Array,
  fovYDeg: number,
  aspect: number,
  near: number,
  far: number,
): Float32Array {
  const f = 1.0 / Math.tan((fovYDeg * Math.PI) / 360);
  const nf = 1 / (near - far);

  out.fill(0);
  out[0] = f / Math.max(aspect, 1e-4);
  out[5] = f;
  out[10] = (far + near) * nf;
  out[11] = -1;
  out[14] = 2 * far * near * nf;
  return out;
}

export function translationMat4(out: Float32Array, x: number, y: number, z: number): Float32Array {
  out.fill(0);
  out[0] = 1;
  out[5] = 1;
  out[10] = 1;
  out[15] = 1;
  out[12] = x;
  out[13] = y;
  out[14] = z;
  return out;
}

export function rotationXMat4(out: Float32Array, rad: number): Float32Array {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  out.fill(0);
  out[0] = 1;
  out[5] = c;
  out[6] = s;
  out[9] = -s;
  out[10] = c;
  out[15] = 1;
  return out;
}

export function rotationYMat4(out: Float32Array, rad: number): Float32Array {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  out.fill(0);
  out[0] = c;
  out[2] = -s;
  out[5] = 1;
  out[8] = s;
  out[10] = c;
  out[15] = 1;
  return out;
}

export function multiplyMat4(out: Float32Array, a: Float32Array, b: Float32Array): Float32Array {
  const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
  const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
  const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
  const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];

  for (let col = 0; col < 4; col++) {
    const idx = col * 4;
    const b0 = b[idx];
    const b1 = b[idx + 1];
    const b2 = b[idx + 2];
    const b3 = b[idx + 3];
    out[idx] = a00 * b0 + a10 * b1 + a20 * b2 + a30 * b3;
    out[idx + 1] = a01 * b0 + a11 * b1 + a21 * b2 + a31 * b3;
    out[idx + 2] = a02 * b0 + a12 * b1 + a22 * b2 + a32 * b3;
    out[idx + 3] = a03 * b0 + a13 * b1 + a23 * b2 + a33 * b3;
  }
  return out;
}

export function invertMat4(out: Float32Array, m: Float32Array): Float32Array | null {
  const m00 = m[0], m01 = m[1], m02 = m[2], m03 = m[3];
  const m10 = m[4], m11 = m[5], m12 = m[6], m13 = m[7];
  const m20 = m[8], m21 = m[9], m22 = m[10], m23 = m[11];
  const m30 = m[12], m31 = m[13], m32 = m[14], m33 = m[15];

  const b00 = m00 * m11 - m01 * m10;
  const b01 = m00 * m12 - m02 * m10;
  const b02 = m00 * m13 - m03 * m10;
  const b03 = m01 * m12 - m02 * m11;
  const b04 = m01 * m13 - m03 * m11;
  const b05 = m02 * m13 - m03 * m12;
  const b06 = m20 * m31 - m21 * m30;
  const b07 = m20 * m32 - m22 * m30;
  const b08 = m20 * m33 - m23 * m30;
  const b09 = m21 * m32 - m22 * m31;
  const b10 = m21 * m33 - m23 * m31;
  const b11 = m22 * m33 - m23 * m32;

  const det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (Math.abs(det) < 1e-12) return null;
  const invDet = 1.0 / det;

  out[0] = (m11 * b11 - m12 * b10 + m13 * b09) * invDet;
  out[1] = (m02 * b10 - m01 * b11 - m03 * b09) * invDet;
  out[2] = (m31 * b05 - m32 * b04 + m33 * b03) * invDet;
  out[3] = (m22 * b04 - m21 * b05 - m23 * b03) * invDet;
  out[4] = (m12 * b08 - m10 * b11 - m13 * b07) * invDet;
  out[5] = (m00 * b11 - m02 * b08 + m03 * b07) * invDet;
  out[6] = (m32 * b02 - m30 * b05 - m33 * b01) * invDet;
  out[7] = (m20 * b05 - m22 * b02 + m23 * b01) * invDet;
  out[8] = (m10 * b10 - m11 * b08 + m13 * b06) * invDet;
  out[9] = (m01 * b08 - m00 * b10 - m03 * b06) * invDet;
  out[10] = (m30 * b04 - m31 * b02 + m33 * b00) * invDet;
  out[11] = (m21 * b02 - m20 * b04 - m23 * b00) * invDet;
  out[12] = (m11 * b07 - m10 * b09 - m12 * b06) * invDet;
  out[13] = (m00 * b09 - m01 * b07 + m02 * b06) * invDet;
  out[14] = (m31 * b01 - m30 * b03 - m32 * b00) * invDet;
  out[15] = (m20 * b03 - m21 * b01 + m22 * b00) * invDet;
  return out;
}

/**
 * NDC koordinatından z = 0 düzlemiyle ışın kesişimini bulup grup yerele çevirir.
 */
export function intersectNdcWithPlaneZ0(
  ndcX: number,
  ndcY: number,
  invProj: Float32Array,
  camY: number,
  camZ: number,
  groupY: number,
): { x: number; y: number } | null {
  // NDC (ndcX, ndcY, -1, 1) -> view uzayı noktası
  const vx = invProj[0] * ndcX + invProj[4] * ndcY + invProj[8] * -1 + invProj[12];
  const vy = invProj[1] * ndcX + invProj[5] * ndcY + invProj[9] * -1 + invProj[13];
  const vz = invProj[2] * ndcX + invProj[6] * ndcY + invProj[10] * -1 + invProj[14];
  const vw = invProj[3] * ndcX + invProj[7] * ndcY + invProj[11] * -1 + invProj[15];

  if (Math.abs(vw) < 1e-8) return null;
  const rx = vx / vw;
  const ry = vy / vw;
  const rz = vz / vw;
  if (Math.abs(rz) < 1e-6) return null;

  // Kamera (0, camY, camZ)'den çıkan ışın: P(t) = (0, camY, camZ) + t * (rx, ry, rz)
  // P_z(t) = 0 => t = -camZ / rz
  const t = -camZ / rz;
  if (t <= 0) return null;

  const worldX = t * rx;
  const worldY = camY + t * ry;
  return { x: worldX, y: worldY - groupY };
}

export type LinearRgb = [number, number, number];

function srgbChannelToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function hexToLinearRgb(hex: string): LinearRgb {
  const clean = hex.startsWith("#") ? hex.slice(1) : hex;
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;
  return [srgbChannelToLinear(r), srgbChannelToLinear(g), srgbChannelToLinear(b)];
}

export function lerpLinearRgb(out: LinearRgb, target: LinearRgb, alpha: number): void {
  out[0] += (target[0] - out[0]) * alpha;
  out[1] += (target[1] - out[1]) * alpha;
  out[2] += (target[2] - out[2]) * alpha;
}

export function cloneLinearRgb(rgb: LinearRgb): LinearRgb {
  return [rgb[0], rgb[1], rgb[2]];
}
