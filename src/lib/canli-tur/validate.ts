import { furnitureAnchor } from "./furniture";
import rooms from "../../../public/selvi-8ee10db5/rooms.json";
import runs from "./grid.json";
import { walls, lookup, validLayout } from "../../app/sanal-tur/layout-data";
import { schema, type Snapshot } from "./document";

const grid = new Uint8Array(runs[runs.length - 1][0] + 1);
let start = 0;
for (const [end, value] of runs) {
  grid.fill(value, start, end + 1);
  start = end + 1;
}
export function roomAt(x: number, y: number) {
  const col = Math.round(x * 25);
  return x >= 0 && col < 1190 && y >= 0
    ? grid[Math.round(y * 25) * 1190 + col] & 127
    : 0;
}
export class InvalidDocument extends Error {}
function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new InvalidDocument(message);
}
function unique(values: unknown[]) {
  check(new Set(values).size === values.length, "Yinelenen kimlik");
}
const faces = new Map(walls.map((w) => [w.join(","), w]));
function surface(a: Snapshot["annotations"][number]) {
  const { normal, world, faceKey, surface } = a.anchor;
  const [key, side] = faceKey.split("/");
  const box = faces.get(key);
  check(
    surface === "wall" &&
      box &&
      /^[xy][+-]$/.test(side) &&
      faceKey === key + "/" + side,
    "Geçersiz yüzey",
  );
  const axis = side[0] === "x" ? 0 : 1,
    sign = side[1] === "+" ? 1 : -1;
  check(
    normal.every((v, i) => v === (axis === i ? sign : 0)),
    "Geçersiz normal",
  );
  for (const point of [world, ...(a.points ?? [])]) {
    check(
      point.every((v, i) =>
        i === axis
          ? Math.abs(v - box[i + (sign > 0 ? 3 : 0)]) < 0.001
          : v >= box[i] - 0.001 && v <= box[i + 3] + 0.001,
      ),
      "Yüzey dışında",
    );
    check(
      [0.04, 0.12, 0.24, 0.4].some(
        (d) =>
          roomAt(point[0] + normal[0] * d, point[1] + normal[1] * d) ===
          a.roomId,
      ),
      "Oda dışında",
    );
  }
}
export const limit = 2 * 1024 * 1024;
export function validate(input: unknown) {
  if (typeof input === "string") {
    check(new TextEncoder().encode(input).length <= limit, "Dosya çok büyük");
    input = JSON.parse(input);
  }
  check(
    new TextEncoder().encode(JSON.stringify(input)).length <= limit,
    "Belge çok büyük",
  );
  const doc = schema.parse(input);
  check(
    !doc.endedAt || Date.parse(doc.endedAt) >= Date.parse(doc.startedAt),
    "Tarih sırası",
  );
  const { units, layers } = doc.scope;
  unique(units);
  unique(layers);
  const allowed = (key: string) => units.includes(lookup(key)?.unit ?? -1);
  for (const s of [doc.before, doc.after]) {
    check(
      validLayout(s.layout) && Object.keys(s.layout).every(allowed),
      "Geçersiz düzen",
    );
    const all = [...s.annotations, ...s.notes, ...s.places];
    unique(all.map((a) => a.id));
    unique(s.annotations.map((a) => a.code));
    for (const a of all) {
      if (a.roomId !== null)
        check(units.includes(rooms[a.roomId - 1]?.unit), "Oda kapsam dışında");
      if ("annotationId" in a && a.annotationId)
        check(
          s.annotations.some(
            (m) => m.id === a.annotationId && m.roomId === a.roomId,
          ),
          "Kopuk bağlantı",
        );
      if ("pose" in a)
        check(
          roomAt(a.pose.x, a.pose.y) === a.roomId &&
            a.pose.z > 0 &&
            a.pose.z < 2.85,
          "Geçersiz konum",
        );
    }
    let count = 0;
    for (const a of s.annotations) {
      check(
        a.unit === rooms[a.roomId - 1].unit && layers.includes(a.layer),
        "Kapsam dışında",
      );
      if (a.anchor.surface === "object") {
        const { objectId, faceKey, world, normal, local } = a.anchor;
        check(
          a.kind === "furniture" &&
            !a.points &&
            !a.objectId &&
            normal.join() === "0,0,1",
          "Geçersiz nesne işareti",
        );
        if (faceKey === "removed") {
          check(
            !objectId && !local && world.every((n) => Math.abs(n) < 100),
            "Kaldırılan nesne",
          );
        } else {
          const expected = objectId && furnitureAnchor(objectId, s.layout);
          check(
            expected &&
              lookup(objectId!)?.unit === a.unit &&
              faceKey === "top" &&
              local?.join() === expected.local?.join() &&
              world.join() === expected.world.join(),
            "Nesne konumu",
          );
        }
        continue;
      }
      check(
        !a.anchor.local &&
          !a.anchor.objectId &&
          (!a.objectId || lookup(a.objectId)?.unit === a.unit),
        "Geçersiz nesne",
      );
      count += a.points?.length ?? 0;
      check(count <= 20000, "Nokta sınırı");
      surface(a);
    }
  }
  return doc;
}
