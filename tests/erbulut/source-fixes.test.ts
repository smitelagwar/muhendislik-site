import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {join} from "node:path";
import {architectureWalker, parseManifest} from "../../src/lib/sanal-tur/ihsan-erbulut/manifest";
import {verifyDetails} from "../../src/lib/sanal-tur/ihsan-erbulut/details";
const dir=join(process.cwd(),"public","ihsan-erbulut");
const json=(name:string)=>JSON.parse(readFileSync(join(dir,name),"utf8"));
const m=parseManifest(json("manifest.json"));
const e=verifyDetails(json(m.electricalDetails!.file),m.electrical.devices);
type Node={translation?:number[];extras?:{karaDeviceId?:string;karaPhase?:string}};
function modelNodes(file:string):Node[]{
  const b=readFileSync(join(dir,file));assert.equal(b.toString("ascii",0,4),"glTF");
  const length=b.readUInt32LE(12);return JSON.parse(b.toString("utf8",20,20+length)).nodes;
}
test("general drawing note 40 governs ordinary socket and switch boxes in data and both physical meshes",()=>{
 const outlets=m.electrical.devices.filter(d=>d.render3D&&d.category==="kuvvetli"&&/priz/i.test(d.label));
 const switches=m.electrical.devices.filter(d=>d.render3D&&d.category==="aydinlatma"&&/anahtar/i.test(d.label));
 assert.equal(outlets.length,42);assert.equal(outlets.filter(d=>d.roomId?.endsWith("-mutfak")).length,12);
 assert.equal(switches.length,26);
 for(const [file,phase] of [[m.assets.electrical.file,"rough"],[m.phaseLayers!.finish.file,"finish"]]){
  const byId=new Map(modelNodes(file).map(n=>[n.extras?.karaDeviceId,n]));
  for(const [list,y] of [[outlets,.40],[switches,1.10]] as const){
   for(const d of list){const n=byId.get(d.id);assert.ok(n,d.id);assert.equal(n.extras?.karaPhase,phase);
    assert.match(d.heightNote??"",/genel not 40/i); assert.ok(Math.abs(d.position[1]-y)<.0001,d.id);
    assert.ok(Math.abs(n.translation![1]-y)<.0001,d.id);}
  }
 }
});
test("a source marker without a montaged face never acquires an invented installation or viewpoint",()=>{
 const drawn=m.electrical.devices.filter(d=>!d.render3D);
 assert.equal(drawn.length,58);assert.equal(drawn.filter(d=>d.label==="Daire tablosu").length,4);
 for(const d of drawn){assert.deepEqual(d.phases,[]);assert.equal(e.devices[d.id].focus?.kind,"room-only");}
 for(const c of e.circuits){assert.ok(c.limit?.length,c.id);if(c.endpointIds.length===0)assert.notEqual(c.sourceStatus,"paftadan",c.id);}
 assert.equal(m.electrical.routes.length,223);assert.ok(m.electrical.routes.every(r=>r.sourceStatus==="paftadan"));
});
test("actual WC lamps and bathroom sockets have visible standable device views, not room redirects",()=>{
 const walk=architectureWalker(m.triangles);
 for(const id of ["el-061","el-062","el-063","el-064","el-113","el-116","el-119","el-122"]){
  const d=m.electrical.devices.find(v=>v.id===id)!;const f=e.devices[id].focus!;
  assert.equal(f.kind,"device",id);assert.deepEqual(f.target,d.position);assert.ok(walk([f.camera[0],f.camera[2]]),id);
 }
 assert.equal(m.electrical.devices.filter(d=>d.render3D && e.devices[d.id].focus?.kind==="device").length,149);
});
test("normal furnishing occlusion remains disclosed without treating partly clear chair edges as solid",()=>{
 const status=(id:string)=>e.devices[id].status??"";
 for(const id of ["el-006","el-016","el-026","el-036"])assert.match(status(id),/yatak başlığı/);
 for(const id of ["el-010","el-020"])assert.match(status(id),/antre dolabı/);
 for(const id of ["el-009","el-019","el-029","el-039"])assert.match(status(id),/tüm yüzü kapalı değildir/);
});