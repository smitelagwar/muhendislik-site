// Lens clearance for the illustrative street trees: do not let a single close
// leaf blade turn into an opaque screen-sized polygon. Keep distant leaves,
// tree shadows, building shading and eye coordinates unchanged.
const from=.90, to=1.45;
const isBlade = object => /^SITE_R\d+__08_/.test(object.name);
const fade = d => { const t=Math.max(0,Math.min(1,(d-from)/(to-from)));return t*t*(3-2*t); };
const b2=(x,y)=>2*(x%2)+3*(y%2)-4*(x%2)*(y%2);
const threshold=(x,y)=>(4*b2(x,y)+b2(Math.floor(x/2),Math.floor(y/2))+.5)/16;
export function lensHit(hit,x,y) {
  return !isBlade(hit.object) || fade(hit.distance)>threshold(Math.floor(x),Math.floor(y));
}
const modified=new WeakSet();
export function dressLeafMaterial(object,material) {
  if(!isBlade(object)||modified.has(material)||!material.isMeshStandardMaterial)return;
  modified.add(material);
  const before=material.onBeforeCompile,base=material.customProgramCacheKey();
  material.onBeforeCompile=function(shader,renderer){
    before.call(this,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
      float sdLeafDistance=length(vViewPosition);
      if(sdLeafDistance < ${to.toFixed(2)}){
        vec2 sdP=floor(gl_FragCoord.xy);
        vec2 sdA=mod(sdP,2.0), sdB=mod(floor(sdP/2.0),2.0);
        float sdThreshold=(4.0*(2.0*sdA.x+3.0*sdA.y-4.0*sdA.x*sdA.y)+2.0*sdB.x+3.0*sdB.y-4.0*sdB.x*sdB.y+.5)/16.0;
        if(smoothstep(${from.toFixed(2)},${to.toFixed(2)},sdLeafDistance)<=sdThreshold)discard;
      }`);
  };
  material.customProgramCacheKey=()=>base+';selvi-local-leaf-lens';
  material.needsUpdate=true;
}
