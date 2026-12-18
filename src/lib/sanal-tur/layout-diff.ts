import rooms from "../../../public/selvi/rooms.json";
import {
  deleted,
  isCopy,
  lookup,
  origin,
  type Layout,
} from "../../app/sanal-tur/layout-data";
import { roomAt } from "../canli-tur/validate";

export type DiffOperation = "added" | "moved" | "rotated" | "deleted";

export type LayoutDiffItem = {
  id: string;
  label: string;
  unit: number;
  roomId: number | null;
  roomLabel: string;
  operation: DiffOperation;
  deltaAngleDeg: number;
};

export type LayoutDiffGroup = {
  key: string;
  unit: number;
  roomId: number | null;
  title: string;
  items: LayoutDiffItem[];
};

export type LayoutDiffSummary = {
  total: number;
  counts: Record<DiffOperation, number>;
  groups: LayoutDiffGroup[];
};

const roomById = new Map(rooms.map((r) => [r.id, r]));

function classifyOperation(
  id: string,
  move: [number, number, number, number],
  base: [number, number, number, number],
): DiffOperation | null {
  if (deleted(move)) return "deleted";
  if (id.includes("~")) return "added";
  const movedDist = Math.hypot(
    move[0] - base[0],
    move[1] - base[1],
    move[2] - base[2],
  );
  const rotated = ((move[3] % 360) + 360) % 360 !== 0;
  if (movedDist > 0.005) return "moved";
  if (rotated) return "rotated";
  return null;
}

/**
 * Computes real room-by-room furniture differences between a personal/saved
 * layout and the original distributed Selvi layout (`{}`).
 * Falls back to apartment-level grouping when a piece lies outside room grid cells.
 */
export function computeLayoutDiff(layout: Layout): LayoutDiffSummary {
  const counts: Record<DiffOperation, number> = {
    added: 0,
    moved: 0,
    rotated: 0,
    deleted: 0,
  };
  const groupMap = new Map<string, LayoutDiffGroup>();

  for (const [id, move] of Object.entries(layout)) {
    const piece = lookup(id);
    if (!piece) continue;
    const base = origin(piece);
    const op = classifyOperation(id, move, base);
    if (!op) continue;

    counts[op] += 1;

    const sampleX = op === "deleted" ? base[0] : move[0];
    const sampleY = op === "deleted" ? base[1] : move[1];
    const detectedRoomId = roomAt(sampleX, sampleY);
    const detectedRoom =
      detectedRoomId && roomById.get(detectedRoomId)?.unit === piece.unit
        ? roomById.get(detectedRoomId)
        : undefined;

    const roomId = detectedRoom ? detectedRoom.id : null;
    const unitTitle = piece.unit ? `Daire ${piece.unit}` : "Kat holü";
    const roomLabel = detectedRoom ? detectedRoom.label : unitTitle;
    const groupTitle = detectedRoom
      ? piece.unit
        ? `${unitTitle} · ${detectedRoom.label}`
        : detectedRoom.label
      : `${unitTitle} · Genel`;
    const key = roomId ? `room:${roomId}` : `unit:${piece.unit}`;

    let group = groupMap.get(key);
    if (!group) {
      group = {
        key,
        unit: piece.unit,
        roomId,
        title: groupTitle,
        items: [],
      };
      groupMap.set(key, group);
    }

    group.items.push({
      id,
      label: isCopy(piece) ? `${piece.label} (kopya)` : piece.label,
      unit: piece.unit,
      roomId,
      roomLabel,
      operation: op,
      deltaAngleDeg: move[3],
    });
  }

  const groups = [...groupMap.values()].sort((a, b) => {
    if (a.unit !== b.unit) return a.unit - b.unit;
    return a.title.localeCompare(b.title, "tr");
  });
  for (const g of groups) {
    g.items.sort((a, b) => a.label.localeCompare(b.label, "tr"));
  }

  return {
    total: counts.added + counts.moved + counts.rotated + counts.deleted,
    counts,
    groups,
  };
}
