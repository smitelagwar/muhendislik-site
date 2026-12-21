// Camera envelope only (metres, Three.js Y up); not thermal or construction geometry.
// Selvi's 47.30 x 23.30 envelope, eave +13.50, ridge +17.00, terminal +17.50.
export const envelope = {x0:-.35,x1:47.65,z0:-23.65,z1:.35,top:17.85};
const mid=[23.65,8.55,-11.65];
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const toward=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
export function insideEnvelope(p){
  return p[0]>envelope.x0&&p[0]<envelope.x1&&p[2]>envelope.z0&&p[2]<envelope.z1&&p[1]<envelope.top;
}
// Project out through the first exterior face on the centre-to-eye ray.
// Grade is applied separately so the orbit can never escape below the site.
export function outsideEye(p,grade){
  const q=[p[0],Math.max(p[1],grade+.32),p[2]];
  if(!insideEnvelope(q))return q;
  const x=q[0]-mid[0],z=q[2]-mid[2],y=q[1]-mid[1];
  const t=Math.min(Math.abs(x)>1e-6?24/Math.abs(x):Infinity,Math.abs(z)>1e-6?12/Math.abs(z):Infinity,y>1e-6?9.30/y:Infinity);
  if(!Number.isFinite(t))return [q[0],envelope.top+.01,q[2]];
  return [mid[0]+x*t,Math.max(grade+.32,mid[1]+y*t),mid[2]+z*t];
}
function segmentCrosses(p,q){
  let lo=0,hi=1;
  for(const [k,min,max] of [[0,envelope.x0,envelope.x1],[2,envelope.z0,envelope.z1],[1,-Infinity,envelope.top]]){
    const v=q[k]-p[k];
    if(Math.abs(v)<1e-9){if(p[k]<=min||p[k]>=max)return false;continue;}
    const a=(min-p[k])/v,b=(max-p[k])/v;
    lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
    if(hi<=lo)return false;
  }
  return true;
}
export function planFlight(p,q){
  if(!segmentCrosses(p,q))return null;
  const polar=v=>{const dx=v[0]-mid[0],dz=v[2]-mid[2];return [Math.atan2(dx,dz),Math.hypot(dx,dz)];};
  const [a,r]=polar(p),[b,s]=polar(q);
  const turn=Math.atan2(Math.sin(b-a),Math.cos(b-a));
  return {a,r,s,turn};
}
export function flightEye(p,q,path,t,grade){
  if(t<=0)return p;if(t>=1)return q;
  if(!path)return outsideEye(toward(p,q,t),grade);
  const angle=path.a+t*path.turn;
  let r=mix(path.r,path.s,t);
  const y=mix(p[1],q[1],t);
  // A horizontal half-orbit around the building, never a chord through its rooms.
  if(y<envelope.top)r=Math.max(r, Math.min(24/Math.max(1e-8,Math.abs(Math.sin(angle))),12/Math.max(1e-8,Math.abs(Math.cos(angle))))+.50);
  return outsideEye([mid[0]+r*Math.sin(angle),y,mid[2]+r*Math.cos(angle)],grade);
}
export function boundedTarget(p,grade){return [clamp(p[0],envelope.x0-3,envelope.x1+3),clamp(p[1],grade,envelope.top+3),clamp(p[2],envelope.z0-3,envelope.z1+3)];}
// The street-side retail close-up sits inside the line of planned saplings.
// Approach/retract vertically at each clear marked eye before crossing crowns.
export function treeSafeFlight(p,q,guard){
  if(!guard)return {p,q,path:planFlight(p,q)};
  const cap=v=>[v[0],Math.max(6.45,v[1]),v[2]], hiP=cap(p),hiQ=cap(q);
  const len=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
  const up=len(p,hiP),across=len(hiP,hiQ),down=len(hiQ,q),sum=up+across+down||1;
  return {p,q,path:planFlight(hiP,hiQ),hiP,hiQ,up:up/sum,down:down/sum};
}
export function treeSafeEye(route,t,grade){
  const {p,q,path,hiP,hiQ,up,down}=route;
  if(!hiP)return flightEye(p,q,path,t,grade);
  if(t<=0)return p;if(t>=1)return q;
  if(up>0&&t<up)return toward(p,hiP,t/up);
  if(down>0&&t>1-down)return toward(hiQ,q,(t-1+down)/down);
  return flightEye(hiP,hiQ,path,(t-up)/Math.max(.0000001,1-up-down),grade);
}
