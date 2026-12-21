import assert from 'node:assert/strict';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
await MeshoptDecoder.ready;

// Reopen actual packed mesh and check each AO coordinate, not just a material declaration.
export function checkOcclusion(buf, g) {
  const bin=28+buf.readUInt32LE(12);
  let bindings=0;
  const groups=new Set(), validated=new Set();
  for(const mesh of g.meshes)for(const p of mesh.primitives){
    const m=g.materials[p.material], ao=m.occlusionTexture;
    if(!ao)continue;
    const t=g.textures[ao.index], src=g.images[t.source??t.extensions?.EXT_texture_webp?.source], ch=ao.texCoord??0;
    const shell=m.name.startsWith('SF_SKIN/')||m.name.startsWith('R3 | Boyanmış sıcak bazalt podium '); const type=shell?'SF_shell_contact':'SF_room_contact';
    assert.equal(src.name,type,m.name+' atlas');
    groups.add(type);bindings++;
    const other=[m.pbrMetallicRoughness?.baseColorTexture,m.pbrMetallicRoughness?.metallicRoughnessTexture,m.normalTexture,m.emissiveTexture].filter(Boolean);
    for(const ref of other)assert.notEqual(ref.texCoord??0,ch,m.name+' collision between tiled finish and atlas UV');
    if(shell||other.length)assert.ok(ch>=1,m.name+' separate atlas UV');
    if(ch===0){assert.equal(other.length,0);assert.equal(type,'SF_room_contact');}
    const id=p.attributes['TEXCOORD_'+ch],a=g.accessors[id];assert.ok(a,m.name+' AO UV channel missing');assert.equal(a.type,'VEC2');assert.equal(a.componentType,5126);assert.equal(a.count,g.accessors[p.attributes.POSITION].count);
    if(!validated.has(id)){
      const v=g.bufferViews[a.bufferView],ext=v.extensions?.EXT_meshopt_compression,stride=(ext?.byteStride??v.byteStride??8);
      let data=buf,base=bin+(v.byteOffset??0)+(a.byteOffset??0);
      if(ext){assert.equal(ext.buffer,0);data=Buffer.alloc(ext.count*ext.byteStride);let start=bin+(ext.byteOffset??0);MeshoptDecoder.decodeGltfBuffer(data,ext.count,ext.byteStride,buf.subarray(start,start+ext.byteLength),ext.mode,ext.filter??'NONE');base=a.byteOffset??0;}
      let lo=[1,1],hi=[0,0];for(let i=0;i<a.count;i++)for(let j=0;j<2;j++){const f=data.readFloatLE(base+i*stride+j*4);assert.ok(Number.isFinite(f)&&f>=-1e-5&&f<=1.00001,mesh.name+' out-of-bounds atlas UV '+f);lo[j]=Math.min(lo[j],f);hi[j]=Math.max(hi[j],f);}
      assert.ok((hi[0]-lo[0])*(hi[1]-lo[1])>1e-7,m.name+' no AO coverage');validated.add(id);
    }
  }
  assert.equal(groups.size,2);assert.ok(bindings>=22);return validated.size;
}
