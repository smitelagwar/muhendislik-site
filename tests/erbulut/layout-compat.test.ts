import {test} from "node:test";import assert from "node:assert/strict";import {createHash} from "node:crypto";import {readFileSync} from "node:fs";import {join} from "node:path";import {parseManifest,type Manifest} from "../../src/lib/sanal-tur/ihsan-erbulut/manifest";
type Node={children?:number[];matrix?:number[];translation?:number[];rotation?:number[];scale?:number[];extras?:{karaEditable?:boolean;karaItemId?:string}};
function signature(m:Manifest,dir:string) {
 const anchors=Object.entries(m.furnitureSectors??{}).sort(([u],[v])=>u.localeCompare(v)).map(([unit,a])=>{const b=readFileSync(join(dir,a.file)),g=JSON.parse(b.toString("utf8",20,20+b.readUInt32LE(12))) as {nodes:Node[]};
 const parents=new Map<number,number>();g.nodes.forEach((n,i)=>n.children?.forEach(c=>parents.set(c,i)));
 return [unit,g.nodes.flatMap((n,i)=>{if(!n.extras?.karaEditable||!n.extras.karaItemId)return [];const ancestry=[];let k:number|undefined=i;while(k!==undefined){const p=g.nodes[k];ancestry.push([p.matrix??null,p.translation??[0,0,0],p.rotation??[0,0,0,1],p.scale??[1,1,1]]);k=parents.get(k)}return [[n.extras.karaItemId,ancestry]]}).sort((u,v)=>String(u[0]).localeCompare(String(v[0])))];
 });
 return createHash("sha256").update(JSON.stringify({anchors,triangles:m.triangles,fences:m.doorFences,clear:m.navClearanceM,obstacles:m.obstacles.map(o=>[o.id,o.footprint])})).digest("hex");
}
test("A visual-only release preserves saved furniture poses; changed geometry cannot reuse the original layout key",()=>{const dir=join(process.cwd(),"public/ihsan-erbulut"),m=parseManifest(JSON.parse(readFileSync(join(dir,"manifest.json"),"utf8")));const historical="v5-26fd25f89b94c4b1",sameGeometry=signature(m,dir)==="c8e20470a73973461af23de3cebb7c5ff8a2b152fe406a8d283d5d1fe6f1dc79";assert.equal(m.layoutRevision===historical || m.revision===historical,sameGeometry);});
