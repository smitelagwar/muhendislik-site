import {
  hidden,
  isCopy,
  lookup,
  positionOf,
  type Layout,
} from "../../app/sanal-tur/layout-data";
import type { Snapshot } from "./document";

type Mark = Snapshot["annotations"][number];
export function furnitureAnchor(
  id: string,
  layout: Layout,
): Mark["anchor"] | undefined {
  const p = lookup(id);
  if (!p || hidden(p, layout) || (isCopy(p) && !layout[id])) return;
  const [x, y, z] = positionOf(p, layout);
  return {
    world: [x, y, z + p.size[2] / 2],
    normal: [0, 0, 1],
    surface: "object",
    faceKey: "top",
    objectId: id,
    local: [0, 0, p.size[2] / 2],
  };
}
export function furnitureUpdates(
  snapshot: Snapshot,
  next: Layout,
  roomAt: (x: number, y: number) => number,
) {
  const edits: { type: string; value: unknown }[] = [];
  for (const mark of snapshot.annotations) {
    const id = mark.anchor.objectId;
    if (!id) continue;
    const anchor = furnitureAnchor(id, next);
    if (!anchor) {
      const { objectId: _, local: __, ...rest } = mark.anchor;
      edits.push({
        type: "annotation.upsert",
        value: {
          ...mark,
          anchor: { ...rest, faceKey: "removed" },
          text: ("Bağlı eşya kaldırıldı · " + mark.text).slice(0, 2000),
        },
      });
      continue;
    }
    if (JSON.stringify(anchor.world) === JSON.stringify(mark.anchor.world))
      continue;
    const roomId = roomAt(anchor.world[0], anchor.world[1]) || mark.roomId;
    edits.push({
      type: "annotation.upsert",
      value: { ...mark, roomId, anchor },
    });
    if (roomId !== mark.roomId) {
      for (const note of snapshot.notes)
        if (note.annotationId === mark.id)
          edits.push({ type: "note.upsert", value: { ...note, roomId } });
      for (const place of snapshot.places)
        if (place.annotationId === mark.id)
          edits.push({
            type: "place.upsert",
            value: { ...place, annotationId: undefined },
          });
    }
  }
  return edits;
}
