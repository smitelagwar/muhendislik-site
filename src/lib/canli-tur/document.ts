import { z } from "zod";
import { lookup, type Layout } from "../../app/sanal-tur/layout-data";

const n = z.number(),
  id = z.string().regex(/^[\w~-]{1,100}$/);
const text = z.string().trim().min(1).max(2000);
const unit = z.union([z.literal(0), z.int().min(10).max(15)]);
const roomId = z.int().positive();
const layer = z.enum(["electrical", "decor", "site"]);
const vector = z.tuple([n, n, n]);
export const pose = z.strictObject({
  x: n,
  y: n,
  z: n,
  yaw: n,
  pitch: n.min(-Math.PI / 2).max(Math.PI / 2),
  fovDeg: n.positive().lt(180),
  aspect: n.positive(),
});
const anchor = z.strictObject({
  world: vector,
  normal: vector,
  surface: z.enum(["wall", "floor", "ceiling", "object"]),
  faceKey: text,
  objectId: id.optional(),
  local: vector.optional(),
});
const annotation = z.strictObject({
  id,
  code: id,
  layer,
  roomId,
  unit,
  text: text.or(z.literal("")),
  kind: z.enum([
    "circle",
    "pen",
    "socket-triple",
    "tv",
    "panel",
    "ac",
    "two-way",
    "paint",
    "counter",
    "tile",
    "cabinet",
    "ceiling",
    "repair",
    "check",
    "remove",
    "missing",
    "socket-double",
    "socket",
    "switch",
    "light",
    "data",
    "line",
    "arrow",
    "measure",
    "note",
    "defect",
    "furniture",
  ]),
  status: z.enum(["open", "done", "pending"]),
  anchor,
  points: z.array(vector).min(2).max(256).optional(),
  objectId: id.optional(),
});
const annotationId = id.optional();
const state = z.strictObject({
  layout: z.record(id, z.tuple([n, n, n, n])),
  annotations: z.array(annotation).max(500),
  notes: z.array(z.strictObject({ id, text, roomId: roomId.nullable(), annotationId })).max(500),
  places: z.array(z.strictObject({ id, title: text, roomId, pose, annotationId })).max(500),
  lighting: z.enum(["day", "night"]),
});
export const sceneVersion = "selvi-8ee10db5";
export const schema = z.strictObject({
  schema: z.literal("canli-tur-v1"),
  project: z.literal("selvi"),
  sceneVersion: z.literal(sceneVersion),
  title: text,
  startedAt: z.iso.datetime(),
  endedAt: z.iso.datetime().nullable(),
  scope: z.strictObject({
    units: z.array(unit).min(1).max(7),
    layers: z.array(layer).min(1).max(3),
  }),
  before: state,
  after: state,
});
export type Meeting = z.infer<typeof schema>;
export type Snapshot = Meeting["after"];

export function begin(
  title: string,
  scope: Meeting["scope"],
  layout: Layout,
  previous?: Snapshot,
): Meeting {
  const before: Snapshot = structuredClone(
    previous ?? {
      layout,
      annotations: [],
      notes: [],
      places: [],
      lighting: "day",
    },
  );
  for (const key of Object.keys(before.layout)) {
    if (!scope.units.includes(lookup(key)?.unit ?? -1)) delete before.layout[key];
  }
  before.annotations = before.annotations.filter(
    (a) => scope.units.includes(a.unit) && scope.layers.includes(a.layer),
  );
  const ids = new Set(before.annotations.map((a) => a.id));
  const visible = (a: { annotationId?: string }) => !a.annotationId || ids.has(a.annotationId);
  before.notes = before.notes.filter(visible);
  before.places = before.places.filter(visible);
  return {
    schema: "canli-tur-v1",
    project: "selvi",
    sceneVersion,
    title,
    scope: structuredClone(scope),
    startedAt: new Date().toISOString(),
    endedAt: null,
    before,
    after: structuredClone(before),
  };
}
