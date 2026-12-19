import { strict as assert } from "node:assert";
import { test } from "node:test";
import { orient, inTriangle, walker, walkStep, parseManifest, type Point2, type Triangle } from "../../src/lib/sanal-tur/suheyla-kara/manifest";

const square: Triangle[] = [[[0,0],[3,0],[0,3]], [[3,0],[3,3],[0,3]]];
test("triangles accept either winding and reject outside", () => {
  assert.ok(orient([0,0],[1,0],[0,1]) > 0);
  assert.equal(inTriangle([1,1], square[0]), true);
  assert.equal(inTriangle([1,1], [...square[0]].reverse() as Triangle), true);
  assert.equal(inTriangle([3,3], square[0]), false);
});
test("pre-eroded CAD nav is not eroded twice, furniture uses avatar clearance", () => {
  const obs = [{ id: "sofa", footprint: [[1,1],[2,1],[2,2],[1,2]] as Point2[] }];
  assert.equal(walker(square, obs, true)([.12, .15]), true);
  assert.equal(walker(square, obs)([.12, .15]), false);
  assert.equal(walker(square, obs, true)([.91, 1.5]), false);
  assert.equal(walker(square, obs, true)([.76, 1.5]), true);
});
test("movement respects walls and slides laterally", () => {
  const canStand = walker(square, [{ id: "sofa", footprint: [[1,1],[2,1],[2,2],[1,2]] }], true);
  const from: Point2 = [.4,1.5];
  const p = walkStep(from, 2.1, 0, canStand);
  assert.ok(p[0] < .85 && p[0] > .7, String(p));
  const q = walkStep([.76,1.7], 1.4, -.43, canStand);
  assert.ok(q[1] < 1.3 && q[0] < .85, String(q));
});
test("invalid and neighboring project data cannot load", () => {
  assert.throws(() => parseManifest(null), /Proje kimliği/);
  assert.throws(() => parseManifest({ projectId: "mustafa-selvi", schemaVersion: 1 }), /Proje kimliği/);
});

import { mayPlace, offsetFootprint } from "../../src/lib/sanal-tur/suheyla-kara/edit";
test("local edit rejects protected opening and footprint solid collision",() => {
  const a:[[number,number],[number,number],[number,number],[number,number]]=[[1,1],[2,1],[2,2],[1,2]];
  const existing=[{id:"fixed",footprint:[[2.5,1],[3.5,1],[3.5,2],[2.5,2]] as Point2[]}];
  const doors=[{id:"door-1",footprint:[[.1,.1],[1.15,.1],[1.15,1.15],[.1,1.15]] as Point2[]}];
  assert.equal(mayPlace("move",a,()=>true,existing,doors),false);
  const elsewhere=offsetFootprint(a,[1.5,1.5],{id:"move",x:5,z:5,rotation:Math.PI/2});
  assert.equal(mayPlace("move",elsewhere,()=>true,existing,doors),true);
  const overlaps=offsetFootprint(a,[1.5,1.5],{id:"move",x:3,z:1.5,rotation:0});
  assert.equal(mayPlace("move",overlaps,()=>true,existing,doors),false);
});
