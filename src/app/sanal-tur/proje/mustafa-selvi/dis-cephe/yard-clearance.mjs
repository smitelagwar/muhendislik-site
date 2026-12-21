import {Box3} from 'three';
// Multi-material GLB nodes are Groups. Their drawable children may have lost
// the SITE prefix; context visibility must be inherited instead of guessed.
export function siteTag(mesh) {
 for(let node=mesh;node;node=node.parent)if(/^SITE_R(?:3|5)__/.test(node.name))return node.name;
 return '';
}
export function indexCars(meshes) {
 const byCar=new Map();
 for(const mesh of meshes) {
  const id=siteTag(mesh).match(/^SITE_R5__Otopark[_ ]+(\d+)/);if(!id)continue;
  let box=byCar.get(id[1]);if(!box)byCar.set(id[1],box=new Box3());box.expandByObject(mesh,true);
 }
 return {count:byCar.size,correct(p,radius){
  let z=p.y;for(const box of byCar.values()){
    const a=Math.max(box.min.x-p.x,p.x-box.max.x,0),b=Math.max(box.min.z-p.z,p.z-box.max.z,0),d=Math.hypot(a,b);
    if(d<radius)z=Math.max(z,box.max.y+Math.sqrt(Math.max(0,radius*radius-d*d))+.012);
  }
  if(z===p.y)return false;p.y=z;return true;
 }};
}
