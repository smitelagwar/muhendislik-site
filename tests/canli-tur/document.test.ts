import test from "node:test";
import assert from "node:assert/strict";
import sample from "./example.json";
import { validate } from "../../src/lib/canli-tur/validate";
import { begin } from "../../src/lib/canli-tur/document";

test("iki JSON turu ve bağımsız kopya", () => {
  const d = validate(sample);
  assert.deepEqual(validate(JSON.stringify(validate(JSON.stringify(d)))), d);
  const next = begin("Yeni", d.scope, {}, d.after);
  next.after.notes[0].text = "Yeni";
  assert.deepEqual(next.before, d.after);
  assert.notEqual(d.after.notes[0].text, "Yeni");
});
const invalid: Record<string, (d: typeof sample) => void> = {
  secret: (d) => Object.assign(d, { token: "x" }),
  unit: (d) => (d.scope.units = [11]),
  room: (d) => (d.after.annotations[0].roomId = 99),
  point: (d) => (d.after.annotations[0].anchor.world[0] = 7),
  ref: (d) => (d.after.notes[0].annotationId = "lost"),
  repeat: (d) => d.after.notes.push(d.after.notes[0]),
  number: (d) => (d.after.places[0].pose.x = Infinity),
  lighting: (d) => (d.after.lighting = "unknown"),
  layout: (d) => (d.after.layout = { fake: [0, 0, 0, 0] }),
  version: (d) => (d.sceneVersion = "old"),
};
for (const [name, edit] of Object.entries(invalid))
  test(name, () => {
    const d = structuredClone(sample);
    edit(d);
    assert.throws(() => validate(d));
  });
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import manifest from "../../src/lib/canli-tur/selvi-8ee10db5.json";
test("Selvi kaynak ve paket bütünlüğü", () => {
  for (const [file, hash] of Object.entries(manifest)) {
    assert.equal(createHash("sha256").update(readFileSync(file.replace("public/selvi/", "public/selvi-8ee10db5/"))).digest("hex"), hash, file);
  }
});
import {stroke} from "../../src/lib/canli-tur/stroke";
import {differences} from "../../src/lib/canli-tur/differences";
test("üç katmanda yüzey çizimi ve farklar",()=>{
 const d=validate(sample);
 const base=d.after.annotations[0];
 for(const layer of d.scope.layers){
  for(const kind of ["circle","arrow","line","measure","pen"] as const){
   const points=stroke(kind,base.anchor,[5.5,4.2,1.1]);
   assert.ok(points.every(p=>p[0]===5.5));
   if(kind==="circle")assert.equal(points.length,49);
   const id=layer+"-"+kind;
   d.after.annotations.push({...base,kind,id,code:id,layer,points});
  }
 }
 assert.equal(validate(d).after.annotations.length,16);
 assert.equal(differences(d).length,18);
});
