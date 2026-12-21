import {Vector3, Triangle, Box3} from 'three';

// A small static broad phase only for the planned saplings, not the building or
// the whole scene. It uses the rendered GLB triangles (including transforms),
// not guessed CAD crown radii. The guard only acts at lens-to-surface contact.
export function indexCanopies(meshes,accept=m=>/^SITE_R\d+__0[78]_/.test(m.name)) {
  const cells = new Map(), step = .65, key = (x,y,z) => x+':'+y+':'+z;
  const bounds = new Box3(), tri = new Triangle(), min = new Vector3(), max = new Vector3();
  const pieces = meshes.filter(accept);
  const count = pieces.reduce((n,m)=>n+Math.floor((m.geometry.index?.count??m.geometry.attributes.position.count)/3),0);
  const faces = new Float32Array(count*9), seen = new Uint32Array(count);
  let face = 0, stamp = 0;
  for(const mesh of pieces) {
    mesh.updateWorldMatrix(true,false);
    const {index,attributes:{position}}=mesh.geometry;
    const verts = new Float32Array(position.count*3), p = new Vector3();
    for(let k=0;k<position.count;k++) p.fromBufferAttribute(position,k).applyMatrix4(mesh.matrixWorld).toArray(verts,k*3);
    const n=index?.count??position.count;
    for(let i=0;i+2<n;i+=3,face++) {
      const read=(v,k)=>v.fromArray(verts,3*(index?index.getX(k):k));
      read(tri.a,i); read(tri.b,i+1); read(tri.c,i+2);
      tri.a.toArray(faces,face*9);tri.b.toArray(faces,face*9+3);tri.c.toArray(faces,face*9+6);
      min.copy(tri.a).min(tri.b).min(tri.c);max.copy(tri.a).max(tri.b).max(tri.c);
      bounds.expandByPoint(min);bounds.expandByPoint(max);
      for(let x=Math.floor(min.x/step);x<=Math.floor(max.x/step);x++)
      for(let y=Math.floor(min.y/step);y<=Math.floor(max.y/step);y++)
      for(let z=Math.floor(min.z/step);z<=Math.floor(max.z/step);z++) {
        const id=key(x,y,z);let list=cells.get(id);if(!list)cells.set(id,list=[]);list.push(face);
      }
    }
  }
  const near = new Vector3(), check = new Vector3(), requested = new Vector3();
  function blocked(p,rad) {
    if(bounds.isEmpty() || bounds.distanceToPoint(p)>rad) return false;
    if(++stamp>=0xffffffff){seen.fill(0);stamp=1;}
    for(let x=Math.floor((p.x-rad)/step);x<=Math.floor((p.x+rad)/step);x++)
    for(let y=Math.floor((p.y-rad)/step);y<=Math.floor((p.y+rad)/step);y++)
    for(let z=Math.floor((p.z-rad)/step);z<=Math.floor((p.z+rad)/step);z++){
      const ids=cells.get(key(x,y,z));if(!ids)continue;
      for(const k of ids){if(seen[k]===stamp)continue;seen[k]=stamp;
        tri.a.fromArray(faces,k*9);tri.b.fromArray(faces,k*9+3);tri.c.fromArray(faces,k*9+6);
        if(tri.closestPointToPoint(p,near).distanceToSquared(p)<rad*rad)return true;
      }
    }
    return false;
  }
  return {
    blocked,
    // First try a small sideways/outward correction at the same eye height.
    // Seed directions with the direction away from the building; preserve target.
    correct(eye,target,radius) {
      if(!blocked(eye,radius))return false;
      requested.copy(eye); const theta=Math.atan2(eye.z-target.z,eye.x-target.x);
      for(let ring=1;ring<=16;ring++) for(let k=0;k<16;k++){
        const a=theta+(k%2?-1:1)*Math.ceil(k/2)*Math.PI/8;
        check.set(requested.x+ring*.12*Math.cos(a),requested.y,requested.z+ring*.12*Math.sin(a));
        if(!blocked(check,radius)){eye.copy(check);return true;}
      }
      // Defensive fallback for an unexpectedly dense new crown. Above its world
      // bound there cannot be a tree triangle within the eye clearance.
      eye.y=bounds.max.y+radius+.01;return true;
    },
    faces:face
  };
}
