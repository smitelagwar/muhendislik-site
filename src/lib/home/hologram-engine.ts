// Etkileşimli halftone hologram sabitleri ve GPU impuls halkası yönetimi

export type HologramSubject = "building" | "bust" | "mosque";
export type HologramAtmosphere = "obsidian" | "crimson" | "alabaster";

export const HOLOGRAM_GRID_SIZE = 228;
export const HOLOGRAM_POINT_COUNT = HOLOGRAM_GRID_SIZE * HOLOGRAM_GRID_SIZE; // 51.984 düzenli halftone mikro-kare
export const DEFAULT_SCATTER_BOOST = 0.5;

export const MAX_IMPULSES = 24;
export const IMPULSE_LIFETIME_SEC = 1.9;
export const IMPULSE_DECAY_RATE = 2.7;

export interface ImpulseRing {
  /** vec4(x, y, t0, strength) — toplam 24 yuva */
  impPosTimeStrength: Float32Array;
  /** vec4(vx, vy, radius, kind) — toplam 24 yuva (kind: 0=şok dalgası, 1=iz) */
  impVelRadiusKind: Float32Array;
  cursor: number;
  lastPushTimeSec: number;
}

export function createImpulseRing(): ImpulseRing {
  return {
    impPosTimeStrength: new Float32Array(MAX_IMPULSES * 4),
    impVelRadiusKind: new Float32Array(MAX_IMPULSES * 4),
    cursor: 0,
    lastPushTimeSec: -Infinity,
  };
}

export function clearImpulseRing(ring: ImpulseRing): void {
  ring.impPosTimeStrength.fill(0);
  ring.impVelRadiusKind.fill(0);
  ring.cursor = 0;
  ring.lastPushTimeSec = -Infinity;
}

export function pushImpulse(
  ring: ImpulseRing,
  x: number,
  y: number,
  t0Sec: number,
  strength: number,
  vx: number,
  vy: number,
  radius: number,
  kind: 0 | 1,
): void {
  const idx = ring.cursor * 4;
  ring.impPosTimeStrength[idx] = x;
  ring.impPosTimeStrength[idx + 1] = y;
  ring.impPosTimeStrength[idx + 2] = t0Sec;
  ring.impPosTimeStrength[idx + 3] = strength;

  ring.impVelRadiusKind[idx] = vx;
  ring.impVelRadiusKind[idx + 1] = vy;
  ring.impVelRadiusKind[idx + 2] = radius;
  ring.impVelRadiusKind[idx + 3] = kind;

  ring.cursor = (ring.cursor + 1) % MAX_IMPULSES;
  ring.lastPushTimeSec = Math.max(ring.lastPushTimeSec, t0Sec);
}

export function hasActiveImpulse(ring: ImpulseRing, nowSec: number): boolean {
  if (ring.lastPushTimeSec < 0) return false;
  return nowSec - ring.lastPushTimeSec <= IMPULSE_LIFETIME_SEC;
}

export function computeImpulsePeakEnergy(ring: ImpulseRing, nowSec: number): number {
  let peak = 0;
  for (let i = 0; i < MAX_IMPULSES; i++) {
    const off = i * 4;
    const strength = ring.impPosTimeStrength[off + 3];
    if (strength <= 0) continue;
    const tau = nowSec - ring.impPosTimeStrength[off + 2];
    if (tau < 0 || tau > IMPULSE_LIFETIME_SEC) continue;
    const val = strength * Math.exp(-IMPULSE_DECAY_RATE * tau);
    if (val > peak) peak = val;
  }
  return Math.min(1, peak);
}

export function buildHalftoneGridGeometry(
  gridSize: number,
  worldSpan: number = 4.1,
): { positions: Float32Array; gridUvs: Float32Array; count: number } {
  const count = gridSize * gridSize;
  const positions = new Float32Array(count * 3);
  const gridUvs = new Float32Array(count * 2);

  let idx = 0;
  for (let gy = 0; gy < gridSize; gy++) {
    const v = (gy + 0.5) / gridSize;
    const y = (0.5 - v) * worldSpan;
    const uvY = 1.0 - v;
    for (let gx = 0; gx < gridSize; gx++) {
      const u = (gx + 0.5) / gridSize;
      const x = (u - 0.5) * worldSpan;

      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = 0;

      gridUvs[idx * 2] = u;
      gridUvs[idx * 2 + 1] = uvY;
      idx++;
    }
  }

  return { positions, gridUvs, count };
}
