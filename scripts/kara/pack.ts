import { createHash } from "node:crypto";
import { scrubGlb, scrubTexture } from "./texture-metadata";
import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { resolve, join } from "node:path";
import { brotliCompressSync, constants } from "node:zlib";
import { DEFAULT_PHASES, verifyDetails } from "../../src/lib/sanal-tur/suheyla-kara/details";
import {
  ASSETS_BY_MODE, MODES, FLOOR_ID, PROJECT_ID, parseManifest, walker, inPolygon,
  type Point2, type Point3, type Triangle, type Room, type Obstacle, type Manifest, type FurnitureVariant, type StructuralWitness,
} from "../../src/lib/sanal-tur/suheyla-kara/manifest";

const stage = resolve(process.argv[2] || "../staging");
const candidate = process.argv.includes("--candidate");
const prepare = process.argv.includes("--write");
const fallback = process.argv.includes("--local-light-only") ? resolve("../../suheyla-kara-tipkat/staging") : null;
if(fallback && !candidate) throw Error("Yerel ışık denemesi sürüm paketi olamaz.");
const publicPath = resolve("public", PROJECT_ID);
const json = (name: string) => JSON.parse(readFileSync(join(stage, name), "utf8"));
const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
const nav = json("navigation.json");
const o = fallback ? JSON.parse(readFileSync(join(fallback,"furniture-obstacles.json"),"utf8")) : json("furniture-obstacles.json");
const e = json("electrical.json");
const structuralWitnesses: Record<string, StructuralWitness>|undefined = existsSync(join(stage,"soffit-views.json")) ? Object.fromEntries(Object.entries(json("soffit-views.json") as Record<string, {position:Point3;target:Point3;fov:number;cadId:string}>).map(([id,{position,target,fov,cadId}])=>[id,{position,target,fov,cadId,rawSoffitM:2.50,finishSoffitM:2.48}])) : undefined;
const cameraOverrides: Record<string, NonNullable<Room["viewCamera"]>> = existsSync(join(stage,"web-opening-views.json")) ? json("web-opening-views.json") : {};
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
const variantSource=existsSync(join(stage,"furniture-layout-variants.json"))?json("furniture-layout-variants.json"):undefined;
const furnitureVariant:FurnitureVariant|undefined=variantSource?{
  roomId:normalizer(variantSource.doorAccess.roomId),avatarRadiusM:variantSource.doorAccess.portalAvatarRadiusM,
  defaultLabel:variantSource.doorAccess.defaultLabel,alternateLabel:variantSource.doorAccess.alternateLabel,
  changes:variantSource.changes.map((s:{id:string,offsetWebXYZ:Point3,alternateFootprint:Point2[]})=>({
    id:normalizer(s.id),offset:s.offsetWebXYZ,footprint:s.alternateFootprint,
  })),
}:undefined;
const balanced=existsSync(join(stage,"normal-gallery-poses.json"))?Object.fromEntries(Object.entries(json("normal-gallery-poses.json") as Record<string,NonNullable<Room["viewCamera"]>>).map(([id,{position,target,fov}])=>[id,{position,target,fov}])):undefined;
const openingCameras={...cameraOverrides,...(balanced??structuralWitnesses)};
const rooms: Room[] = nav.rooms.map((r: Room) => ({
  id: normalizer(r.id), unit: normalizer(r.unit), label: label(r.label), spawn: r.spawn, lookAt: r.lookAt, ...(r.roomOutline ? { roomOutline: r.roomOutline } : {}), ...(r.id===furnitureVariant?.roomId ? {access:"viewpoint-only" as const} : r.access ? { access: r.access } : {}), ...((openingCameras[r.id]??r.viewCamera) ? {viewCamera:openingCameras[r.id]??r.viewCamera}:{}),
}));
const triangles = nav.triangles as Triangle[];
const navClearanceM = nav.avatarClearance;
const obstacles: Obstacle[] = o.obstacles.map((v: Obstacle) => ({ id: normalizer(v.id), footprint: v.footprint }));
const entryRoom = "d7-salon";
const doorFences: Obstacle[] = (nav.doorFences ?? o.doorSweeps ?? []).map((a:Obstacle)=>({ id:normalizer(a.id), footprint:a.footprint }));
const devices = e.devices.map((d: Record<string, unknown>) => ({
  id: normalizer(d.id),
  label: d.label, category: d.category, sourceStatus: d.sourceStatus,
  position: d.position as Point3, planPosition: d.planPosition as Point3,
  render3D: d.render3D, heightNote: d.heightNote, notes: d.notes,
  phases: (d.presentation as {phases?:string[]}|undefined)?.phases,
  ...(d.roomId && rooms.some((r) => r.id === d.roomId) ? { roomId: d.roomId } : {}),
}));
const routes = e.routes.map((r: Record<string, unknown>) => ({
  id: normalizer(r.id), category: r.category, sourceStatus: r.sourceStatus, points: r.points as Point2[],
}));
const canStand = walker(triangles, obstacles, true, furnitureVariant?.avatarRadiusM);
const blocked = rooms.filter((room) => !canStand([room.spawn[0], room.spawn[2]]));
const cameraTest=walker(triangles,obstacles,true,.20);
for(const [roomId, view] of [...Object.entries(openingCameras),...Object.entries(structuralWitnesses??{})]){
  const match=rooms.find(r=>r.id===roomId);
  const loc:Point2=[view.position[0],view.position[2]];
  if(!match?.roomOutline?.some(q=>inPolygon(loc,q.outer)&&!q.holes.some(h=>inPolygon(loc,h)))||
    !cameraTest(loc)||typeof view.fov !== "number"||view.fov<40||view.fov>62) throw Error("Oda web açılış açısı güvenli değil: "+roomId);
}

function detachedRoomIds(can: ReturnType<typeof walker>, expectedWalk?: string) {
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
    .filter((r) => r.access !== "viewpoint-only" || r.id === expectedWalk)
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
if(furnitureVariant){
  const room=furnitureVariant.roomId;
  const alternateFootprints=new Map(furnitureVariant.changes.map(x=>[x.id,x.footprint]));
  const alt=obstacles.map(x=>alternateFootprints.has(x.id)?{...x,footprint:alternateFootprints.get(x.id)!}:x);
  const sourceGate=detachedRoomIds(canStand,room);
  const altGate=detachedRoomIds(walker(triangles,alt,true,furnitureVariant.avatarRadiusM),room);
  if(sourceGate.length!==1||sourceGate[0]!==room||altGate.length)throw Error("D7’nin kaynak bakışı ve yürünebilir önerisi aynı kapı açıklığında doğrulanamadı.");
  console.log({furnitureVariantSourceDisconnected:sourceGate,alternateWalkConnected:altGate.length===0,radiusM:furnitureVariant.avatarRadiusM});
}
if (process.argv.includes("--navigation-only")) process.exit(0);

const safeGlb = (buf: Buffer, name: string) => {
  if (buf.length <= 20 || buf.readUInt32LE(0) !== 0x46546c67 || buf.readUInt32LE(4) !== 2 ||
    buf.readUInt32LE(8) !== buf.length || buf.readUInt32LE(16) !== 0x4e4f534a) throw Error("glTF 2.0 değil: " + name);
  const len = buf.readUInt32LE(12);
  if (len <= 0 || len > buf.length - 20) throw Error("Bozuk GLB: " + name);
  const document = buf.toString("utf8", 20, 20 + len).trim();
  if (/(?:^|["\s])[A-Z]:[/\\]|file:\/\/|\.dwg\b|\.dxf\b|\.blend\b/i.test(document)) throw Error("Olası özel kaynak izi: " + name);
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
    sourceBeamIds:(gltf.nodes??[]).filter((node:{extras?:{karaLayer?:string;karaId?:string}})=>node.extras?.karaLayer==="beam"&&node.extras.karaId).map((node:{extras:{karaId:string}})=>node.extras.karaId),
  };
};
const write = (name: string, bytes: Buffer) => {
  const file = join(publicPath, name);
  if (existsSync(file) && sha(readFileSync(file)) !== sha(bytes)) throw Error("Bağıl varlık özeti çakıştı: " + name);
  writeFileSync(file, bytes);
};
const secureLabels = (value: unknown) => typeof value === "string" && value.trim() &&
  !/[a-z]:[\\/]|file:\/\/|https?:\/\/|\.dwg\b|\.dxf\b|\.blend\b/i.test(value) ? value.trim().slice(0,310) : undefined;
const emit = (name: string, ext: "glb"|"webp"|"json", inputDir = stage, customData?: Buffer) => {
  const raw=customData??readFileSync(join(inputDir,name+"."+ext));
  const bytes=ext==="glb"?scrubGlb(raw):ext==="webp"?scrubTexture(raw):raw;
  const info=ext==="glb"?safeGlb(bytes,name):ext==="webp"?{
    webp:bytes.length>12&&bytes.subarray(0,4).toString()==="RIFF"&&bytes.subarray(8,12).toString()==="WEBP",
  }:{};
  if("webp" in info&&!info.webp)throw Error("Gerçek WebP eksik: "+name);
  const digest=sha(bytes);
  return {bytes,name,info,spec:{file:name+"-"+digest.slice(0,16)+"."+ext,sha256:digest,bytes:bytes.length}};
};

const detail = verifyDetails({
  version:2,
  phases:Array.isArray(e.phases)?e.phases:DEFAULT_PHASES,
  circuits:(e.circuits??[]).map((c:{
    id:string;label:string;ref:string;unitId?:string;category:string;sourceStatus:string;panelId?:string;
    endpointIds:string[];tracks:{targetId?:string;points:Point2[];status:string}[];
    evidence?:{source?:string;limit?:string};
  })=>({
    id:normalizer(c.id),label:c.label,ref:c.ref,unitId:c.unitId??undefined,category:c.category,sourceStatus:c.sourceStatus,
    panelId:c.panelId?normalizer(c.panelId):undefined,
    endpointIds:(c.endpointIds??[]).map(normalizer).filter((id)=>devices.some((d:{id:string})=>d.id===id)),
    tracks:(c.tracks??[]).map((t,i)=>({
      id:normalizer(c.id)+"-"+(i+1),targetId:t.targetId?normalizer(t.targetId):undefined,points:t.points,status:t.status,
    })),
    source:secureLabels(c.evidence?.source),limit:secureLabels(c.evidence?.limit),
  })),
  devices:Object.fromEntries(e.devices.map((d:{
    id:string;mountNote?:string;evidence?:{primary?:string;secondary?:string;limit?:string;status?:string};
    focus?:{camera:Point3;target:Point3;kind:string;roomId?:string}
  })=>[normalizer(d.id),{
    primary:secureLabels(d.evidence?.primary),secondary:secureLabels(d.evidence?.secondary),
    limit:secureLabels(d.evidence?.limit),status:secureLabels(d.evidence?.status),
    mountNote:secureLabels(d.mountNote),
    focus:d.focus?{camera:d.focus.camera,target:d.focus.target,kind:d.focus.kind,roomId:d.focus.roomId}:undefined,
  }])),
},devices);
const byCore=Object.fromEntries(["shell","structure","electrical"].map((name)=>[name,emit(name,"glb")]));
if(structuralWitnesses) for(const witness of Object.values(structuralWitnesses)){
  if(!["shell","structure"].every(name=>("sourceBeamIds" in byCore[name].info)&&byCore[name].info.sourceBeamIds.includes(witness.cadId)))throw Error("Kiriş eşleşmesi iki gerçek mesh içinde yok: "+witness.cadId);
}
const unitIds=[...new Set(rooms.map((r)=>r.unit))].filter((u)=>u!=="ortak").sort();
const sectors=fallback?[]:unitIds.filter((u)=>existsSync(join(stage,"furniture-"+u+".glb")))
  .map((u)=>[u,emit("furniture-"+u,"glb")] as const);
const shared= fallback ? emit("furniture","glb",fallback) :
  sectors.length && existsSync(join(stage,"furniture-shared.glb")) ? emit("furniture-shared","glb") :
  sectors.length && existsSync(join(stage,"furniture-sectors.json")) && json("furniture-sectors.json").ortak?.file === "furniture.glb" &&
    readFileSync(join(stage,"furniture.glb")).length === json("furniture-sectors.json").ortak.bytes ? emit("furniture","glb") :
  sectors.length ? undefined : emit("furniture","glb");
if(shared&&shared.name==="furniture-shared"){
  shared.name="furniture";
  shared.spec.file="furniture-"+shared.spec.sha256.slice(0,16)+".glb";
}
const cover=emit("cover","webp",existsSync(join(stage,"cover.webp"))?stage:fallback??stage);
const lightmaps=readdirSync(stage).filter((n)=>/^sk-(finish|site|ao)-[a-z0-9-]+\.webp$/.test(n))
  .sort().map((name)=>[name,emit(name.slice(0,-5),"webp")] as const);
const roomLighting=existsSync(join(stage,"room-lighting.json"))?json("room-lighting.json"):undefined;
const horizon=existsSync(join(stage,"kara-outdoor.webp"))?emit("kara-outdoor","webp"):undefined;
const phaseLayers={
  slab:emit("electrical-slab","glb"),
  finish:emit("electrical-finish","glb"),
};
const electricalDetails=emit("electrical-inspect","json",stage,Buffer.from(JSON.stringify(detail)+"\n"));
const galleryRows=existsSync(join(stage,"gallery.json"))?(json("gallery.json") as {id:string;label:string;roomId?:string;file:string}[]):[];
const gallery=galleryRows.map((row)=>{
  const item=normalizer(row.id);
  if(row.file!=="gallery-"+item+".webp")throw Error("Galeride beklenmeyen dosya adı: "+row.file);
  return {id:item,label:row.label,roomId:row.roomId,image:emit("gallery-"+item,"webp")};
});
const structureRows=existsSync(join(stage,"structural-gallery.json"))?(json("structural-gallery.json") as {id:string;label:string;roomId:string;file:string}[]):[];
const structureGallery=structureRows.map((row)=>{
  const item=normalizer(row.id),roomId=normalizer(row.roomId);
  if(row.file!=="detail-"+roomId+".webp")throw Error("Beklenmeyen taşıyıcı görsel adı.");
  return {id:item,label:label(row.label),roomId,image:emit("structural-"+item,"webp",stage,readFileSync(join(stage,row.file)))};
});
const assets={...Object.fromEntries(Object.entries(byCore).map(([name,a])=>[name,a.spec])),...(shared?{furniture:shared.spec}:{})};
const content = {
  schemaVersion:1, projectId:PROJECT_ID, floorId:FLOOR_ID,coordinates:"gltf-x-y-z-m", entryRoom,
  cover:cover.spec,rooms,triangles,navClearanceM,obstacles,doorFences,assets,
  furnitureSectors:sectors.length?Object.fromEntries(sectors.map(([unit,file])=>[unit,file.spec])):undefined,
  lightmaps:Object.fromEntries(lightmaps.map(([key,file])=>[key,file.spec])),
  roomLighting,structuralWitnesses,furnitureVariant,
  horizon:horizon?.spec,shots:gallery.length?gallery.map((row)=>({...row,image:row.image.spec})):undefined,
  structuralShots:structureGallery.length?structureGallery.map(row=>({...row,image:row.image.spec})):undefined,
  phaseLayers:{slab:phaseLayers.slab.spec,finish:phaseLayers.finish.spec},electricalDetails:electricalDetails.spec,
  electrical:{devices,routes},
};
const revision=(structuralWitnesses?(candidate?"local-v4-":"v4-"):fallback?"local-v2-":"v2-")+sha(Buffer.from(JSON.stringify(content))).slice(0,16);
const manifest:Manifest=parseManifest({...content,revision});
const payload=Buffer.from(JSON.stringify(manifest)+"\n");
if(payload.length>370_000)throw Error("Açılış manifesti başlangıç bütçesini aştı.");
const buffers=Object.values(byCore).concat(shared?[shared]:[],sectors.map((x)=>x[1]),[cover],lightmaps.map((x)=>x[1]),
  horizon?[horizon]:[],Object.values(phaseLayers),[electricalDetails],gallery.map((x)=>x.image),structureGallery.map((x)=>x.image));
const d7=manifest.furnitureSectors?.[manifest.entryRoom.split("-").slice(0,1)[0]];
const firstNames=new Set(ASSETS_BY_MODE.normal.map((id)=>manifest.assets[id]?.file).filter(Boolean));
if(d7)firstNames.add(d7.file);
if(horizon)firstNames.add(horizon.spec.file);
for(const [name,a] of lightmaps)if(name.startsWith("sk-finish-")||name.startsWith("sk-ao-"))firstNames.add(a.spec.file);
const first=buffers.filter((a)=>firstNames.has(a.spec.file));
const initialRaw=first.reduce((sum,a)=>sum+a.spec.bytes,0);
const initialWire=first.reduce((sum,a)=>sum+(a.spec.file.endsWith(".glb")?
  brotliCompressSync(a.bytes,{params:{[constants.BROTLI_PARAM_QUALITY]:4}}).length:a.spec.bytes),0);
console.log({revision,initialRaw,initialBrotliEstimate:initialWire,roomSectors:sectors.map(([u,b])=>[u,b.spec.bytes]),
  manifestBytes:payload.length,lightmaps:lightmaps.map(([u,b])=>[u,b.spec.bytes]),
  furnitureEditableGate:doorFences.length,phaseLayers:Object.keys(phaseLayers),gallery:gallery.length});
if(!candidate){
  if(sectors.length!==unitIds.length || !d7)throw Error("Her dairenin Web bölgesi ve D7 başlangıcı ayrı olmalı.");
  const isV4=!!(structuralWitnesses&&furnitureVariant);
  if(initialRaw>(isV4?16_500_000:15_300_000)||initialWire>(isV4?9_500_000:8_388_608))throw Error("İlk sahnenin aktarma bütçesi aşıldı.");
  if(isV4&&(Object.keys(structuralWitnesses).length!==5||structureGallery.length!==5||gallery.length!==5||!balanced))throw Error("V4 doğal ve taşıyıcı sahne kanıtları eksik.");
  if(!lightmaps.some(([n])=>n.startsWith("sk-finish-"))||!lightmaps.some(([n])=>n.startsWith("sk-site-"))||
    !horizon||doorFences.length<50||gallery.length<4||detail.circuits.length<40)throw Error("V2 ışık/galeri/etkileşim katmanları eksik.");
}
if(prepare){
  mkdirSync(publicPath,{recursive:true});
  for(const a of buffers)write(a.spec.file,a.bytes);
  writeFileSync(join(publicPath,"manifest.json"),payload);
  console.log("Yerel paket yazıldı. Yayın değil; bağımsız QA ve GO gerekir.");
}
