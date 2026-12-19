import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { architectureWalker, parseManifest, walker, walkStep, type Point2, type Triangle } from "../../src/lib/sanal-tur/suheyla-kara/manifest";
import { mayPlace } from "../../src/lib/sanal-tur/suheyla-kara/edit";

const stage=parseManifest(JSON.parse(readFileSync("public/suheyla-kara/manifest.json","utf8")));
test("A person crosses D7's unchanged architectural chair, not a thin structural boundary",()=>{
  const canWalk=architectureWalker(stage.triangles), blocking=walker(stage.triangles,stage.obstacles,true,.19);
  const chair=stage.obstacles.find(o=>o.id==="sk-d0ba86-chair2")!;
  const center=chair.footprint.reduce<Point2>((s,p)=>[s[0]+p[0]/chair.footprint.length,s[1]+p[1]/chair.footprint.length],[0,0]);
  assert.ok(canWalk(center),String(center));assert.equal(blocking(center),false,"historical bug reproduction");
  const wide=chair.footprint.map(p=>p[0]), left=Math.min(...wide)-.08, right=Math.max(...wide)+.08;
  assert.ok(canWalk([left,center[1]])&&canWalk([right,center[1]]));
  assert.ok(Math.abs(walkStep([left,center[1]],right-left,0,canWalk)[0]-right)<.001);
  assert.equal(mayPlace("test-item",chair.footprint,canWalk,stage.obstacles,stage.doorFences??[]),false,"walking permission must not grant furniture overlap");
  const rectangle=(l:number,r:number):Triangle[]=>[[[l,0],[r,0],[l,1]],[[r,0],[r,1],[l,1]]];
  const separated=architectureWalker([...rectangle(0,1),...rectangle(1.15,2)]);
  assert.ok(walkStep([.3,.5],1.45,0,separated)[0]<=1,"even a long movement cannot tunnel through the wall");
});
test("walkable D7 aperture is independent of chair arrangement; the four window balconies remain viewpoints",()=>{
  assert.equal(stage.rooms.find(r=>r.id==="d7-balkon")?.access,"walk");
  assert.deepEqual(stage.rooms.filter(r=>r.access==="viewpoint-only").map(r=>r.id).sort(),["d10-balkon","d6-balkon","d8-balkon","d9-balkon"]);
  assert.deepEqual(stage.furnitureVariant?.changes.map(c=>c.id).sort(),["sk-d0ba86-chair1","sk-d0ba86-chair2"]);
});
