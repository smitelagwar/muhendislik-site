import type { Asset, ElectricalDevice, Phase, Point2, Point3, SourceStatus } from "./manifest";
import { assetUrl, isPhase } from "./manifest";

export type Track = { id: string; targetId?: string; points: Point2[]; status: "doğrulandı" | "kısmi" };
export type ElectricalCircuit = {
  id: string; label: string; ref: string; unitId?: string; panelId?: string;
  category: "kuvvetli" | "zayif" | "aydinlatma"; sourceStatus: SourceStatus;
  endpointIds: string[]; tracks: Track[]; source?: string; limit?: string;
};
export type PositionDetails = {
  primary?: string; secondary?: string; limit?: string; status?: string;
  mountNote?: string;
  focus?: { camera: Point3; target: Point3; kind: "device" | "room-only"; roomId?: string };
};
export type ElectricalDetails = {
  version: 2;
  phases: { id: Phase; label: string; note: string }[];
  circuits: ElectricalCircuit[];
  devices: Record<string, PositionDetails>;
};

export const DEFAULT_PHASES: ElectricalDetails["phases"] = [
  { id: "slab", label: "Tabliye", note: "Beton içi güzergâh gösterilmez." },
  { id: "rough", label: "Kaba tesisat", note: "Paftadaki elemanların güvenli yüzlere temsili yerleşimi." },
  { id: "finish", label: "Son montaj", note: "Takılmış elemanların eğitim temsili." },
];

const id = (a: unknown): a is string => typeof a === "string" && /^[a-z0-9][a-z0-9-]{0,63}$/.test(a);
const obj = (a: unknown): a is Record<string, unknown> => !!a && typeof a === "object" && !Array.isArray(a);
const text = (a: unknown, n = 320) => typeof a === "string" && a.trim().length > 0 && a.length <= n &&
  !/[a-z]:[\\/]|file:\/\/|https?:\/\/|\.dwg\b|\.dxf\b|\.blend\b/i.test(a);
const optText = (a: unknown, n?: number) => a === undefined || text(a,n);
const p = (a: unknown, n: 2 | 3) => Array.isArray(a) && a.length === n &&
  a.every((x) => typeof x === "number" && Number.isFinite(x) && Math.abs(x) <= 1000);

export function verifyDetails(input: unknown, known: ElectricalDevice[]): ElectricalDetails {
  if (!obj(input) || input.version !== 2 || !Array.isArray(input.phases) || input.phases.length !== 3 ||
      !input.phases.every((a) => obj(a) && isPhase(a.id) && text(a.label,30) && text(a.note)) ||
      !Array.isArray(input.circuits) || input.circuits.length > 200 || !obj(input.devices)) {
    throw Error("Elektrik inceleme verisi eksik.");
  }
  const knownIds = new Set(known.map((d) => d.id));
  const phases = input.phases as ElectricalDetails["phases"];
  if (new Set(phases.map((a) => a.id)).size !== 3) throw Error("Üç tesisat evresi ayrı olmalı.");
  const knownDevice = (a: unknown) => id(a) && knownIds.has(a);
  const knownStatus = (a: unknown) => a === "paftadan" || a === "temsili" || a === "teyit-bekliyor";
  const knownCategory = (a: unknown) => a === "kuvvetli" || a === "zayif" || a === "aydinlatma";
  for (const entry of input.circuits) {
    if (!obj(entry) || !id(entry.id) || !text(entry.label,70) || !text(entry.ref,80) ||
      (entry.unitId !== undefined && !id(entry.unitId)) || (entry.panelId !== undefined && !knownDevice(entry.panelId)) ||
      !knownCategory(entry.category) || !knownStatus(entry.sourceStatus) || !Array.isArray(entry.endpointIds) ||
      entry.endpointIds.length > 75 || !entry.endpointIds.every(knownDevice) ||
      !Array.isArray(entry.tracks) || entry.tracks.length > 75 || !optText(entry.source) || !optText(entry.limit)) {
      throw Error("Devre ve uç eşlemesi geçersiz.");
    }
    for (const track of entry.tracks) {
      if (!obj(track) || !id(track.id) || (track.targetId !== undefined && !knownDevice(track.targetId)) ||
          (track.status !== "doğrulandı" && track.status !== "kısmi") || !Array.isArray(track.points) ||
          track.points.length < 2 || track.points.length > 400 || !track.points.every((a) => p(a,2))) {
        throw Error("Şematik iz geçersiz.");
      }
    }
  }
  for (const [ref, entry] of Object.entries(input.devices)) {
    if (!knownDevice(ref) || !obj(entry) || ![entry.primary,entry.secondary,entry.limit,entry.status,entry.mountNote].every((x) => optText(x))) {
      throw Error("Elektrik elemanı kanıtı geçersiz.");
    }
    const focus = entry.focus;
    if (focus !== undefined && (!obj(focus) || (focus.kind !== "device" && focus.kind !== "room-only") ||
      !p(focus.camera,3) || !p(focus.target,3) || (focus.roomId !== undefined && !id(focus.roomId)))) {
      throw Error("Elektrik kamera odağı geçersiz.");
    }
  }
  return input as unknown as ElectricalDetails;
}

export async function readBytes(asset: Asset, signal: AbortSignal, progress?: (loaded: number) => void) {
  const response = await fetch(assetUrl(asset), { signal, credentials:"same-origin", redirect:"error" });
  if (!response.ok || !response.body) throw Error("Sahne dosyası yüklenemedi.");
  const buffer = new Uint8Array(asset.bytes);
  const reader = response.body.getReader();
  let offset = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (offset + value.byteLength > buffer.length) throw Error("Sahne dosyası beklenenden büyük.");
      buffer.set(value, offset); offset += value.byteLength;
      progress?.(offset);
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  signal.throwIfAborted();
  if (offset !== buffer.length || !globalThis.crypto?.subtle) throw Error("Sahne bütünlüğü doğrulanamadı.");
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  const result = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2,"0")).join("");
  if (result !== asset.sha256) throw Error("Sahne bütünlüğü doğrulanamadı.");
  return buffer.buffer;
}
