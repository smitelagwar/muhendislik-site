export const PROJECT_ID = "ihsan-erbulut" as const;
export const ASSET_ROOT = "/ihsan-erbulut";
export const FLOOR_ID = "normal-kat" as const;
export const MODES = ["normal", "santiye", "elektrik"] as const;
export const REQUIRED_ASSETS = ["shell", "structure", "furniture", "electrical"] as const;
export type Mode = (typeof MODES)[number];
export type AssetId = (typeof REQUIRED_ASSETS)[number];
export type Point2 = [number, number];
export type Point3 = [number, number, number];
export type Triangle = [Point2, Point2, Point2];
export type SourceStatus = "paftadan" | "temsili" | "teyit-bekliyor";
export type Category = "kuvvetli" | "zayif" | "aydinlatma";
export const PHASES = ["slab", "rough", "finish"] as const;
export type Phase = (typeof PHASES)[number];
export type Shot = { id: string; label: string; roomId?: string; image: Asset };
export type RoomLight = { origin: Point3; target: Point3; widthM?: number };
export type StructuralWitness = { position: Point3; target: Point3; fov: number; cadId: string; rawSoffitM: number; finishSoffitM: number };
export type RoomOutline = { outer: Point2[]; holes: Point2[][] };
export type Room = { id: string; unit: string; label: string; spawn: Point3; lookAt: Point3; roomOutline?: RoomOutline[]; viewCamera?: {position: Point3; target: Point3; fov?: number}; access?: "walk" | "viewpoint-only" };
export type Obstacle = { id: string; footprint: Point2[] };
export type FurnitureVariant = { roomId: string; avatarRadiusM: number; defaultLabel: string; alternateLabel: string; changes: { id: string; offset: Point3; footprint: Point2[] }[] };
export type Asset = { file: string; sha256: string; bytes: number };
export type ElectricalDevice = {
  id: string; label: string; category: Category; sourceStatus: SourceStatus;
  position: Point3; planPosition: Point3; roomId?: string; render3D: boolean;
  heightNote?: string; notes?: string[]; phases?: Phase[];
};
export type ElectricalRoute = {
  id: string; category: Category; sourceStatus: SourceStatus; points: Point2[];
};
export type Manifest = {
  schemaVersion: 1;
  projectId: typeof PROJECT_ID;
  revision: string;
  /** Can be shared only across builds with identical measured anchors, placement obstacles, doors and nav geometry. */
  layoutRevision?: string;
  floorId: typeof FLOOR_ID;
  coordinates: "gltf-x-y-z-m";
  cover: { file: string; sha256: string; bytes: number };
  entryRoom: string;
  rooms: Room[];
  triangles: Triangle[];
  navClearanceM: number;
  doorFences?: Obstacle[];
  lightmaps?: Record<string, Asset>;
  roomLighting?: Record<string, RoomLight>;
  structuralWitnesses?: Record<string, StructuralWitness>;
  furnitureVariant?: FurnitureVariant;
  horizon?: Asset;
  phaseLayers?: Record<"slab" | "finish", Asset>;
  electricalDetails?: Asset;
  shots?: Shot[];
  structuralShots?: Shot[];
  obstacles: Obstacle[];
  assets: Record<Exclude<AssetId, "furniture">, Asset> & Partial<Record<"furniture", Asset>>;
  furnitureSectors?: Record<string, Asset>;
  electrical: { devices: ElectricalDevice[]; routes: ElectricalRoute[] };
};
export const ASSETS_BY_MODE: Record<Mode, readonly AssetId[]> = {
  normal: ["shell", "furniture"],
  santiye: ["structure"],
  elektrik: ["structure", "electrical"],
};
export const titleByMode: Record<Mode, string> = {
  normal: "İç mekân",
  santiye: "Şantiye",
  elektrik: "Elektrik",
};
export const unitName = (unit: string) =>
  unit === "ortak" ? "Ortak alan" : /^d[0-9]+$/.test(unit) ? "Daire " + Number(unit.slice(1)) : unit;
export const assetUrl = (asset: Asset) => ASSET_ROOT + "/" + asset.file;
export const routeFor = (mode?: Mode, room?: string) =>
  "/sanal-tur/proje/" + PROJECT_ID + (mode ? "/" + mode : "") +
  (room ? "?oda=" + encodeURIComponent(room) : "");
export const isMode = (s: string): s is Mode => (MODES as readonly string[]).includes(s);

const id = (v: unknown): v is string => typeof v === "string" && /^[a-z0-9][a-z0-9-]{0,63}$/.test(v);
const obj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const sha = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{64}$/.test(v);
const label = (v: unknown) => typeof v === "string" && v.trim().length > 0 && v.length <= 96;
const number = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= 1000;
const point = (v: unknown, size: number) => Array.isArray(v) && v.length === size && v.every(number);
const p2 = (v: unknown): v is Point2 => point(v, 2);
const p3 = (v: unknown): v is Point3 => point(v, 3);
const list = (v: unknown, min: number, max: number): v is unknown[] =>
  Array.isArray(v) && v.length >= min && v.length <= max;
const unique = (values: string[]) => values.length === new Set(values).size;
const category = (v: unknown) => v === "kuvvetli" || v === "zayif" || v === "aydinlatma";
export const isPhase = (v: unknown): v is Phase => v === "slab" || v === "rough" || v === "finish";
const source = (v: unknown) => v === "paftadan" || v === "temsili" || v === "teyit-bekliyor";
const validAsset = (v: unknown, name: string, ext: string, max: number): v is Asset =>
  obj(v) && sha(v.sha256) && v.file === name + "-" + v.sha256.slice(0, 16) + "." + ext &&
  typeof v.bytes === "number" && Number.isSafeInteger(v.bytes) && v.bytes > 0 && v.bytes <= max;

export function orient(a: Point2, b: Point2, c: Point2) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}
const polygonArea = (p: Point2[]) =>
  Math.abs(p.reduce((sum, cur, i) => {
    const next = p[(i + 1) % p.length];
    return sum + cur[0] * next[1] - cur[1] * next[0];
  }, 0)) * .5;
export function inTriangle(p: Point2, t: Triangle) {
  const a = orient(t[0], t[1], p), b = orient(t[1], t[2], p), c = orient(t[2], t[0], p);
  const eps = 1e-8;
  return (a >= -eps && b >= -eps && c >= -eps) || (a <= eps && b <= eps && c <= eps);
}
export function inPolygon([x, z]: Point2, p: Point2[]) {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[i], [bx, bz] = p[j];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
  }
  return inside;
}
export const AVATAR_RADIUS_M = .17;

export function parseManifest(input: unknown): Manifest {
  if (!obj(input) || input.schemaVersion !== 1 || input.projectId !== PROJECT_ID ||
      input.floorId !== FLOOR_ID || !id(input.revision) ||
      input.coordinates !== "gltf-x-y-z-m" || !id(input.entryRoom)) throw Error("Proje kimliği doğrulanamadı.");
  if (input.layoutRevision !== undefined && !id(input.layoutRevision)) throw Error("Yerleşim sürümü doğrulanamadı.");
  if (!validAsset(input.cover, "cover", "webp", 1_000_000)) throw Error("Kapak eksik.");
  const assets = input.assets;
  if (!obj(assets) || Object.keys(assets).some((a) => !REQUIRED_ASSETS.includes(a as AssetId)) ||
      !REQUIRED_ASSETS.filter((a) => a !== "furniture").every((name) => validAsset(assets[name], name, "glb", 11_500_000)) ||
      (assets.furniture !== undefined && !validAsset(assets.furniture,"furniture","glb",6_500_000))) {
    throw Error("Sahne modelleri eksik veya geçersiz.");
  }
  if (input.furnitureSectors === undefined && !assets.furniture) throw Error("Mobilya katmanı eksik.");
  if (input.furnitureSectors !== undefined && (!obj(input.furnitureSectors) ||
      Object.keys(input.furnitureSectors).length < 1 || Object.keys(input.furnitureSectors).length > 12 ||
      !Object.entries(input.furnitureSectors).every(([unit,file]) => /^(d[0-9]{1,3}|ortak)$/.test(unit) &&
        validAsset(file,"furniture-"+unit,"glb",11_500_000)))) throw Error("Daire mobilya bölgeleri geçersiz.");

  const { rooms, triangles, obstacles, electrical } = input;
  if (!list(rooms, 5, 144) || !rooms.every((r) =>
    obj(r) && id(r.id) && id(r.unit) && label(r.label) && p3(r.spawn) && p3(r.lookAt) &&
    Math.hypot(r.lookAt[0] - r.spawn[0], r.lookAt[2] - r.spawn[2]) > .05 &&
    Math.abs(r.spawn[1]) < 1
  )) throw Error("Oda geçiş verileri geçersiz.");
  const safeRooms = rooms as Room[];
  for (const room of safeRooms) {
    if (room.access !== undefined && room.access !== "walk" && room.access !== "viewpoint-only") throw Error("Oda erişimi geçersiz.");
    if (room.viewCamera && (!p3(room.viewCamera.position) || !p3(room.viewCamera.target))) throw Error("Oda bakış açısı geçersiz.");
    if (room.roomOutline === undefined) continue;
    if (!list(room.roomOutline, 1, 24) || !room.roomOutline.every((p) => obj(p) &&
      list(p.outer, 3, 200) && p.outer.every(p2) && list(p.holes, 0, 40) &&
      p.holes.every((h) => list(h, 3, 160) && h.every(p2)))) throw Error("Oda haritası geçersiz: " + room.id);
  }
  const ids = safeRooms.map((r) => r.id);
  if(input.structuralWitnesses!==undefined&&(!obj(input.structuralWitnesses)||Object.keys(input.structuralWitnesses).length>20||
    !Object.entries(input.structuralWitnesses).every(([rid,v])=>{
      if(!ids.includes(rid)||!obj(v)||!p3(v.position)||!p3(v.target)||typeof v.fov!=="number"||v.fov<40||v.fov>68||
        typeof v.cadId!=="string"||!/^[KSP][0-9]{2,5}$/.test(v.cadId)||v.position[1]<1.35||v.position[1]>1.8||v.target[1]<2.0||v.target[1]>3.3||!number(v.rawSoffitM)||!number(v.finishSoffitM)||v.rawSoffitM<2.0||v.rawSoffitM>3.05||v.finishSoffitM>v.rawSoffitM||v.rawSoffitM-v.finishSoffitM>.06) return false;
      const eye:Point2=[v.position[0],v.position[2]];
      return Boolean(safeRooms.find(r=>r.id===rid)?.roomOutline?.some(o=>inPolygon(eye,o.outer)&&!o.holes.some(h=>inPolygon(eye,h))));
    })))throw Error("Kaynak taşıyıcı bakışları geçersiz.");
  if (!unique(ids) || !ids.includes(input.entryRoom)) throw Error("Oda kimliği veya başlangıç noktası geçersiz.");
  if (!list(triangles, 3, 15_000) || !triangles.every((t) => Array.isArray(t) && t.length === 3 &&
      t.every(p2) && Math.abs(orient(t[0], t[1], t[2])) > 1e-7)) throw Error("Yürüyüş ağı eksik.");
  const safeTriangles = triangles as Triangle[];
  if (typeof input.navClearanceM !== "number" || input.navClearanceM < .17 || input.navClearanceM > .25) throw Error("Yürüyüş ağı güvenlik mesafesi doğrulanamadı.");
  if (!list(obstacles, 1, 1600) || !obstacles.every((o) =>
    obj(o) && id(o.id) && list(o.footprint, 3, 32) && o.footprint.every(p2) &&
    polygonArea(o.footprint) > 1e-5)) throw Error("Mobilya çarpışma verileri eksik.");
  const safeObstacles = obstacles as Obstacle[];
  if(input.furnitureVariant!==undefined){
    const v=input.furnitureVariant;
    if(!obj(v)||!id(v.roomId)||v.avatarRadiusM!==.19||typeof v.defaultLabel!=="string"||
      typeof v.alternateLabel!=="string"||v.defaultLabel.length>160||v.alternateLabel.length>160||
      safeRooms.find(r=>r.id===v.roomId)?.access!=="walk"||
      !list(v.changes,2,2)||!v.changes.every((d)=>{
        if(!obj(d)||!id(d.id)||!p3(d.offset)||d.offset[1]!==0||Math.hypot(d.offset[0],d.offset[2])<.1||
          Math.hypot(d.offset[0],d.offset[2])>.55||!list(d.footprint,3,32)||!d.footprint.every(p2))return false;
        const original=safeObstacles.find(o=>o.id===d.id), offset=d.offset, footprint=d.footprint as Point2[];
        return !!original&&original.footprint.length===footprint.length&&original.footprint.every(([x,z])=>
          footprint.some(([nx,nz])=>Math.hypot(nx-x-offset[0],nz-z-offset[2])<.002));
      })||!unique((v.changes as {id:string}[]).map(o=>o.id))) throw Error("Önerilen iki eşyanın pafta farkı doğrulanamadı.");
  }
  if (input.doorFences !== undefined && (!list(input.doorFences, 1, 1100) || !input.doorFences.every((o) =>
    obj(o) && id(o.id) && list(o.footprint, 3, 160) && o.footprint.every(p2) && polygonArea(o.footprint) > 1e-5))) {
    throw Error("Kapı geçiş koruması geçersiz.");
  }
  if (input.lightmaps !== undefined && (!obj(input.lightmaps) || Object.keys(input.lightmaps).length > 16 ||
      !Object.entries(input.lightmaps).every(([name, a]) => /^sk-(finish|site|ao)-[a-z0-9-]+\.webp$/.test(name) &&
        validAsset(a, name.slice(0, -5), "webp", 5_500_000)))) throw Error("Işık atlası geçersiz.");
  if (input.roomLighting !== undefined && (!obj(input.roomLighting) || Object.keys(input.roomLighting).length > 144 ||
      !Object.entries(input.roomLighting).every(([roomId, light]) => {
        if (!ids.includes(roomId) || !obj(light) || !p3(light.origin) || !p3(light.target) ||
            light.origin[1] < .4 || light.origin[1] > 3.5 || light.target[1] < .1 || light.target[1] > 3.0) return false;
        const off = Math.hypot(light.origin[0]-light.target[0], light.origin[2]-light.target[2]);
        if (off < .3 || off > 12 || (light.widthM !== undefined && (typeof light.widthM !== "number" ||
            !Number.isFinite(light.widthM) || light.widthM < .3 || light.widthM > 5))) return false;
        const aim: Point2 = [light.target[0], light.target[2]];
        return Boolean(safeRooms.find((r)=>r.id===roomId)?.roomOutline?.some((a) =>
          inPolygon(aim,a.outer) && !a.holes.some((h)=>inPolygon(aim,h))));
      }))) throw Error("Oda gün ışığı verisi geçersiz.");
  if (input.horizon !== undefined && !validAsset(input.horizon,"erbulut-outdoor","webp",1_000_000)) throw Error("Çevre görünümü geçersiz.");
  if (input.phaseLayers !== undefined && (!obj(input.phaseLayers) ||
      !validAsset(input.phaseLayers.slab, "electrical-slab", "glb", 8_300_000) ||
      !validAsset(input.phaseLayers.finish, "electrical-finish", "glb", 8_300_000))) throw Error("Elektrik evresi eksik.");
  if (input.electricalDetails !== undefined && !validAsset(input.electricalDetails, "electrical-inspect", "json", 750_000)) {
    throw Error("Elektrik inceleme paketi geçersiz.");
  }
  if (input.shots !== undefined && (!list(input.shots, 1, 30) || !input.shots.every((shot) =>
    obj(shot) && id(shot.id) && label(shot.label) && validAsset(shot.image, "gallery-" + shot.id, "webp", 800_000) &&
    (shot.roomId === undefined || (id(shot.roomId) && ids.includes(shot.roomId)))))) throw Error("Galeri paketi geçersiz.");
  if(input.structuralShots!==undefined&&(!list(input.structuralShots,1,20)||!input.structuralShots.every((shot)=>
    obj(shot)&&id(shot.id)&&label(shot.label)&&validAsset(shot.image,"structural-"+shot.id,"webp",800_000)&&
    id(shot.roomId)&&ids.includes(shot.roomId))))throw Error("Taşıyıcı yakın bakışları geçersiz.");
  if (!unique(safeObstacles.map((o) => o.id))) throw Error("Mobilya kimlikleri çakışıyor.");
  const canStand = architectureWalker(safeTriangles);
  const blocked = safeRooms.filter((r) => !canStand([r.spawn[0], r.spawn[2]]));
  if (blocked.length) throw Error("Oda başlangıcı yürünebilir alan dışında: " + blocked.map((r) => r.id).join(", "));
  if (!obj(electrical) || !list(electrical.devices, 1, 2500) || !list(electrical.routes, 0, 1000)) {
    throw Error("Elektrik katmanı eksik.");
  }
  if (!electrical.devices.every((d) => obj(d) && id(d.id) && label(d.label) && category(d.category) &&
      source(d.sourceStatus) && p3(d.position) && p3(d.planPosition) && typeof d.render3D === "boolean" &&
      (d.phases === undefined || (list(d.phases, 0, 3) && d.phases.every(isPhase))) &&
      (d.heightNote === undefined || (typeof d.heightNote === "string" && d.heightNote.length <= 240)) &&
      (d.notes === undefined || (list(d.notes, 0, 20) && d.notes.every((n) => typeof n === "string" && n.length <= 300))) && (d.roomId === undefined || (id(d.roomId) && ids.includes(d.roomId))))) {
    throw Error("Bilinmeyen elektrik elemanı.");
  }
  if (!electrical.routes.every((r) => obj(r) && id(r.id) && category(r.category) &&
      source(r.sourceStatus) &&
      list(r.points, 2, 1000) && r.points.every(p2))) throw Error("Elektrik şeması eksik veya yanıltıcı.");
  if (!unique((electrical.devices as ElectricalDevice[]).map((d) => d.id)) ||
      !unique((electrical.routes as ElectricalRoute[]).map((r) => r.id))) throw Error("Elektrik kimlikleri çakışıyor.");
  return input as unknown as Manifest;
}

function buckets<T>(list: T[], points: (item: T) => Point2[]) {
  const cells = new Map<string, T[]>();
  const size = 1.25;
  const key = (x: number, z: number) => x + ":" + z;
  for (const item of list) {
    const coords = points(item);
    const x = coords.map((p) => p[0]), z = coords.map((p) => p[1]);
    const minX = Math.floor(Math.min(...x) / size), maxX = Math.floor(Math.max(...x) / size);
    const minZ = Math.floor(Math.min(...z) / size), maxZ = Math.floor(Math.max(...z) / size);
    if (maxX - minX > 80 || maxZ - minZ > 80) throw Error("Yürüyüş ağı ölçeği geçersiz.");
    for (let i = minX; i <= maxX; i++) for (let j = minZ; j <= maxZ; j++) {
      const k = key(i, j), arr = cells.get(k);
      if (arr) arr.push(item);
      else cells.set(k, [item]);
    }
  }
  return ([x, z]: Point2) => cells.get(key(Math.floor(x / size), Math.floor(z / size))) ?? [];
}

/** The CAD nav mesh is already inset for a person. Furniture footprints belong to
 * placement, never to walking (including after moving, hiding or restoring furniture). */
export function architectureWalker(triangles: Triangle[]) {
  const nearby = buckets(triangles, t => t);
  return (point: Point2) => nearby(point).some(t => inTriangle(point,t));
}

export function walker(triangles: Triangle[], obstacles: Obstacle[], alreadyCleared = false, radius = AVATAR_RADIUS_M) {
  const nearbyTriangles = buckets(triangles, (t) => t);
  const nearbyObstacles = buckets(obstacles, (o) => o.footprint);
  const offsets = [[0, 0], ...Array.from({ length: 12 }, (_, i) => [
    Math.cos(i * Math.PI / 6) * radius,
    Math.sin(i * Math.PI / 6) * radius,
  ])];
  return ([x, z]: Point2) => {
    const center: Point2 = [x, z];
    if (!nearbyTriangles(center).some((t) => inTriangle(center, t))) return false;
    return offsets.every(([dx, dz]) => {
      const point: Point2 = [x + dx, z + dz];
      return (alreadyCleared || nearbyTriangles(point).some((t) => inTriangle(point, t))) &&
        !nearbyObstacles(point).some((o) => inPolygon(point, o.footprint));
    });
  };
}

/** Short substeps cannot step through thin walls; independent axes slide along surfaces. */
export function walkStep(p: Point2, dx: number, dz: number, canStand: (at: Point2) => boolean): Point2 {
  const count = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .035));
  let [x, z] = p;
  for (let i = 0; i < count; i++) {
    const nx = x + dx / count, nz = z + dz / count;
    if (canStand([nx, nz])) [x, z] = [nx, nz];
    else {
      if (canStand([nx, z])) x = nx;
      if (canStand([x, nz])) z = nz;
    }
  }
  return [x, z];
}

// The phase register distinguishes true overhead fixtures (slab outlet + finish body) from switches on the lighting circuit.
export const isInstalledLuminaire=(d:ElectricalDevice)=>d.render3D && d.category==="aydinlatma" && Boolean(d.phases?.includes("slab") && d.phases.includes("finish"));
