import assert from 'node:assert/strict';
import {BufferGeometry,Float32BufferAttribute,Group,Mesh,MeshBasicMaterial,Vector3} from 'three';
import {indexCanopies} from '../src/app/sanal-tur/proje/mustafa-selvi/dis-cephe/canopy-clearance.mjs';
const mat=new MeshBasicMaterial();
function face(name, indexed=true) {
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute([-1,0,0,1,0,0,0,2,0],3));if(indexed)g.setIndex([0,1,2]);
  const m=new Mesh(g,mat);m.name=name;return m;
}
const group=new Group(), trunk=face('SITE_R3__07_Gövde'),leaf=face('SITE_R3__08_Taç',false),lot=face('SITE_R3__01_Parsel'),other=face('Vitrin');
group.position.set(21,1,-29);group.add(trunk,leaf,lot,other);leaf.position.x=7;lot.position.x=-6;other.position.x=-12;
const index=indexCanopies([trunk,leaf,lot,other]),v=(x,y,z)=>new Vector3(x,y,z), target=v(20,1,-24);
assert.equal(index.faces,2);
for(const x of [21,28]) {
  const eye=v(x,1.9,-29.04);assert.ok(index.blocked(eye,.24));assert.ok(index.correct(eye,target,.24));assert.equal(eye.y,1.9);
  assert.equal(index.blocked(eye,.24),false);const saved=eye.clone();assert.equal(index.correct(eye,target,.24),false);assert.ok(eye.equals(saved));
}
for(const eye of [v(15,1.9,-29),v(9,1.9,-29),v(21,7,-29),v(-500,1,60)]) {
 const before=eye.clone();assert.equal(index.correct(eye,target,.24),false);assert.ok(eye.equals(before));
}
assert.equal(indexCanopies([]).blocked(target,.24),false);
console.log('Actual transformed indexed/non-indexed plant surfaces guarded; hardscape, wall and sky negative controls pass.');