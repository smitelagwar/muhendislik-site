import assert from 'node:assert/strict';import fs from 'node:fs';
import {boundedTarget,outsideEye,insideEnvelope,treeSafeFlight,treeSafeEye,envelope} from '../src/app/sanal-tur/proje/mustafa-selvi/dis-cephe/camera.mjs';
const {views,grade}=JSON.parse(fs.readFileSync(new URL('../public/selvi-cephe/manifest.json',import.meta.url)));
for(const a of views) for(const b of views){if(a.id===b.id)continue;
 const f=treeSafeFlight(a.eye,b.eye,a.id==='zemin'||b.id==='zemin');for(let j=0;j<=200;j++){let p=treeSafeEye(f,j/200,grade);
 assert.ok(!insideEnvelope(p), a.id+' -> '+b.id+' '+j+': '+p);
 assert.ok(p[1]>=grade+.32);if(j===0)assert.deepEqual(p,a.eye);if(j===200)assert.deepEqual(p,b.eye);
 }}
for(let i=0;i<2000;i++){
 const p=[-30+(i*17%980)/10,-12+(i*29%500)/10,-50+(i*23%850)/10];
 const e=outsideEye(p,grade), t=boundedTarget(p,grade);
 assert.ok(!insideEnvelope(e)||[Math.abs(e[0]-envelope.x0),Math.abs(e[0]-envelope.x1),Math.abs(e[1]-envelope.top),Math.abs(e[2]-envelope.z0),Math.abs(e[2]-envelope.z1)].some(n=>n<1e-5));assert.ok(e[1]>=grade+.32);
 assert.ok(t[0]>=envelope.x0-3&&t[0]<=envelope.x1+3&&t[1]>=grade&&t[2]>=envelope.z0-3&&t[2]<=envelope.z1+3);
}
console.log('PASS',views.length*(views.length-1),'directed routes ×201 samples; 2,000 bounds checks');