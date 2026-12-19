import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
import {
  REQUIRED_ASSETS, ASSETS_BY_MODE, MODES, FLOOR_ID, PROJECT_ID, parseManifest, walker,
  type Point2, type Point3, type Triangle, type Room, type Obstacle, type Manifest,
} from "../../src/lib/sanal-tur/suheyla-kara/manifest";

const stage = resolve(process.argv[2] || "../staging");
const candidate = process.argv.includes("--candidate");
const prepare = process.argv.includes("--write");
const publicPath = resolve("public", PROJECT_ID);
const json = (name: string) => JSON.parse(readFileSync(join(stage, name), "utf8"));
const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
const nav = json("navigation.json");
const o = json("furniture-obstacles.json");
const e = json("electrical.json");
if (nav.units !== "m" || nav.coordinateSystem !== "web-y-up" || nav.floorLevel !== 2 || !Array.isArray(nav.rooms)) {
  throw Error("Metrik 2. Kat navigasyon master'ı zorunlu.");
}

const normalizer = (v: unknown) => {
  if (typeof v !== "string" || !/^[a-z0-9-]+$/i.test(v)) throw Error("Geçersiz varlık adı.");
  return v.toLowerCase();
};
const label = (x: string) => x.normalize("NFC").replace(/\s+/g, " ").trim()
  .replace(/^Oturma O\.$/iu, "Oturma odası").replace(/^Yatak O\.$/iu, "Yatak odası")
  .replace(/^Yatak O\. ([0-9]+)$/iu, "Yatak odası $1")
  .replace(/^Antre Holü$/iu, "Antre holü")
  .replace(/^Kat Hol[üu]$/iu, "Kat holü").replace(/^Cocuk O\.$/iu, "Çocuk odası");
const rooms: Room[] = nav.rooms.map((r: Room) => ({
  id: normalizer(r.id), unit: normalizer(r.unit), label: label(r.label), spawn: r.spawn, lookAt: r.lookAt, ...(r.roomOutline ? { roomOutline: r.roomOutline } : {}), ...(r.access ? { access: r.access } : {}),
}));
const triangles = nav.triangles as Triangle[];
const navClearanceM = nav.avatarClearance;
const obstacles: Obstacle[] = o.obstacles.map((v: Obstacle) => ({ id: normalizer(v.id), footprint: v.footprint }));
const entryRoom = "ortak-kat-holu";
const devices = e.devices.map((d: Record<string, unknown>) => ({
  id: normalizer(d.id),
  label: d.label, category: d.category, sourceStatus: d.sourceStatus,
  position: d.position as Point3, planPosition: d.planPosition as Point3,
  render3D: d.render3D, heightNote: d.heightNote, notes: d.notes,
  ...(d.roomId && rooms.some((r) => r.id === d.roomId) ? { roomId: d.roomId } : {}),
}));
const routes = e.routes.map((r: Record<string, unknown>) => ({
  id: normalizer(r.id), category: r.category, sourceStatus: r.sourceStatus, points: r.points as Point2[],
}));
const canStand = walker(triangles, obstacles, true);
const blocked = rooms.filter((room) => !canStand([room.spawn[0], room.spawn[2]]));

function detachedRoomIds(can: ReturnType<typeof walker>) {
  // Independent grid sweep at 5 cm, with segment midpoint checks so gaps
  // narrower than one sample cannot join two components.
  const edge = .05;
  const grid = (n: number) => Math.round(n / edge);
  const start = rooms.find((r) => r.id === entryRoom)?.spawn;
  if (!start) throw Error("Kat holü navigasyon kaydında yok.");
  const queue: Point2[] = [[grid(start[0]), grid(start[2])]];
  const key = (x: number, z: number) => x * 100_000 + z;
  const reached = new Set([key(...queue[0])]);
  const neighbors: Point2[] = [[1,0],[-1,0],[0,1],[0,-1]];
  for (let i = 0; i < queue.length; i++) {
    if (queue.length > 600_000) throw Error("Yürüyüş alanı kat ölçeğini aştı.");
    const [x, z] = queue[i];
    for (const [dx, dz] of neighbors) {
      const a = x + dx, b = z + dz;
      const cell = key(a, b);
      if (reached.has(cell)) continue;
      if (!can([a * edge, b * edge]) || !can([(a + x) * edge / 2, (b + z) * edge / 2])) continue;
      reached.add(cell);
      queue.push([a, b]);
    }
  }
  return rooms
    .filter((r) => r.access !== "viewpoint-only")
    .filter(({ spawn: [x, , z] }) => {
      // The room point itself is validated; try the nearby grid nodes without
      // jumping a separating surface (or comparing by nearest Euclidean ID).
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
        const a = grid(x) + dx, b = grid(z) + dz;
        if (reached.has(key(a,b)) && can([(x + a * edge) / 2, (z + b * edge) / 2])) return false;
      }
      return true;
    }).map((r) => r.id);
}
const detachedRooms = blocked.length ? [] : detachedRoomIds(canStand);
console.log(JSON.stringify({ floor: nav.floorLevel, roomCount: rooms.length, units: [...new Set(rooms.map((r) => r.unit))], blocked, detachedRooms, apparatus: devices.length, routes: routes.length, tri: triangles.length }, null, 2));
if (blocked.length || detachedRooms.length) process.exit(2);
if (process.argv.includes("--navigation-only")) process.exit(0);

const safeGlb = (buf: Buffer, name: string) => {
  if (buf.length <= 20 || buf.readUInt32LE(0) !== 0x46546c67 || buf.readUInt32LE(4) !== 2 ||
    buf.readUInt32LE(8) !== buf.length || buf.readUInt32LE(16) !== 0x4e4f534a) throw Error("glTF 2.0 değil: " + name);
  const len = buf.readUInt32LE(12);
  if (len <= 0 || len > buf.length - 20) throw Error("Bozuk GLB: " + name);
  const document = buf.toString("utf8", 20, 20 + len).trim();
  if (/[A-Z]:[/\\]|file:\/\/|\.dwg\b|\.dxf\b|\.blend\b/i.test(document)) throw Error("Olası özel kaynak izi: " + name);
  const gltf = JSON.parse(document);
  const required = new Set(gltf.extensionsRequired || []);
  if (required.has("KHR_draco_mesh_compression") || required.has("KHR_texture_basisu")) throw Error("Paket dışı decoder gerektiren GLB: " + name);
  for (const item of [...(gltf.buffers || []), ...(gltf.images || [])]) {
    if (typeof item.uri === "string" && !item.uri.startsWith("data:")) throw Error("GLB dış bağlantı içeriyor: " + name);
  }
  if (!gltf.meshes?.length) throw Error("GLB boş: " + name);
  return {
    meshes: gltf.meshes.length,
    materials: gltf.materials?.length ?? 0,
    textures: gltf.images?.length ?? 0,
    nodes: gltf.nodes?.length ?? 0,
  };
};
const write = (name: string, bytes: Buffer) => {
  const file = join(publicPath, name);
  if (existsSync(file) && sha(readFileSync(file)) !== sha(bytes)) throw Error("Bağıl varlık özeti çakıştı: " + name);
  writeFileSync(file, bytes);
};
const buffers = [...REQUIRED_ASSETS, "cover" as const].map((name) => {
  const ext = name === "cover" ? "webp" : "glb";
  const b = readFileSync(join(stage, name + "." + ext));
  const info = ext === "glb" ? safeGlb(b, name) : {
    webp: b.length > 12 && b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP",
  };
  if ("webp" in info && !info.webp) throw Error("Gerçek WebP kapak eksik.");
  const digest = sha(b);
  return { bytes: b, name, info, spec: { file: name + "-" + digest.slice(0, 16) + "." + ext, sha256: digest, bytes: b.length } };
});
const cover = buffers.find((b) => b.name === "cover")!.spec;
const assets = Object.fromEntries(buffers.filter((b) => b.name !== "cover").map(({ name, spec }) => [name, spec]));
const content = {
  schemaVersion: 1, projectId: PROJECT_ID, floorId: FLOOR_ID, coordinates: "gltf-x-y-z-m", entryRoom,
  cover, rooms, triangles, navClearanceM, obstacles, assets, electrical: { devices, routes },
};
const revision = "v1-" + sha(Buffer.from(JSON.stringify(content))).slice(0, 16);
const manifest: Manifest = parseManifest({ ...content, revision });
const payload = Buffer.from(JSON.stringify(manifest) + "\n");
if (payload.length > 350_000) throw Error("Manifest 350 KB başlangıç bütçesini aştı.");
const sizeByMode = Object.fromEntries(MODES.map((mode) => [
  mode, ASSETS_BY_MODE[mode].reduce((sum, id) => sum + manifest.assets[id].bytes, 0),
]));
console.table(Object.fromEntries(buffers.map((b) => [b.name, { bytes: b.spec.bytes, sha: b.spec.sha256, ...b.info }])));
console.log({ revision, packedManifestBytes: payload.length, sizeByMode });
if (!candidate && Math.max(...Object.values(sizeByMode)) > 8_388_608) throw Error("Bir mod 8 MiB transfer bütçesini aştı.");
if (prepare) {
  mkdirSync(publicPath, { recursive: true });
  for (const b of buffers) write(b.spec.file, b.bytes);
  writeFileSync(join(publicPath, "manifest.json"), payload);
  console.log("Paket yeniden üretildi. Sadece test dosyası; bağımsız QA ve GO olmadan yayınlanamaz.");
}
