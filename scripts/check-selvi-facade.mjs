import fs from 'node:fs';
import {checkOcclusion} from './check-selvi-facade-ao.mjs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const dir=fileURLToPath(new URL('../public/selvi-cephe/',import.meta.url)),read=n=>fs.readFileSync(path.join(dir,n));
const manifest=JSON.parse(read('manifest.json')),out={};assert.equal(manifest.views.length,11);
assert.deepEqual(new Set(manifest.views.map(v=>v.id)),new Set(['genel','guneybati','kuzeybati','kuzeydogu','guneydogu','cati','zemin','pencere','giris','sokaktan','sacak']));
for(const v of manifest.views){assert.ok([v.eye,v.target].every(a=>a.length===3&&a.every(Number.isFinite)));assert.ok(Math.hypot(...v.eye.map((n,i)=>n-v.target[i]))>1);}
for(const n of [manifest.model,manifest.sky]){const b=read(n),hash=createHash('sha256').update(b).digest('hex');assert.ok(n.includes(hash.slice(0,14)));out[n]=b.length;}
const b=read(manifest.model);assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.length,b.readUInt32LE(8));const n=b.readUInt32LE(12),g=JSON.parse(b.toString('utf8',20,20+n));assert.equal(b.length-28-n,g.buffers[0].byteLength);
assert.ok(!g.cameras?.length);assert.ok(g.nodes.every(n=>!n.extras));assert.ok(g.images.every(i=>i.bufferView>=0&&!i.uri));assert.ok(g.meshes.length>=80);
for(const v of g.bufferViews){if(v.buffer===0)assert.ok((v.byteOffset??0)+v.byteLength<=g.buffers[0].byteLength);}
for(const t of g.textures){const source=t.source??t.extensions?.EXT_texture_webp?.source;assert.ok(Number.isInteger(source)&&g.images[source],'Referenced texture missing in GLB');}
const occluded=g.materials.filter(m=>m.occlusionTexture);assert.ok(occluded.length>=22);checkOcclusion(b,g);
assert.ok(g.materials.some(m=>m.name.includes('pv')));assert.ok(manifest.notes.some(n=>n.includes('EPS')&&n.includes('XPS')));assert.ok(g.materials.some(m=>m.name.includes('Perde')));
assert.deepEqual(new Set(fs.readdirSync(dir)),new Set(['manifest.json','kapak.webp',manifest.model,manifest.sky]));assert.ok(read('kapak.webp').length>20000);
console.log('PASS',manifest.version,g.meshes.length,'meshes;',g.materials.length,'materials;',g.textures.length,'texture bindings;',occluded.length,'architectural occlusion materials;',manifest.views.length,'views',out);
