/** Coordinates are global CAD metres, z up. UV is the construction-only irradiance bake. */
export const vertex = `
attribute float kind;
varying vec3 pos, axis;
varying float materialId;
varying vec2 lightUV;
void main(){
  pos=position; axis=normal; materialId=kind>7.5?3.:kind; lightUV=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;

export const fragment = `
varying vec3 pos, axis;
varying vec2 lightUV;
varying float materialId;
uniform sampler2D beton, betonN, zemin, zeminN, bims, bimsN, kil, kilN, isik;
uniform float exposure;
const float tau=6.2831853;
float hash(vec2 p){
  vec3 v=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
  v+=dot(v,v.yzx+19.19);
  return fract((v.x+v.y)*v.z);
}
void main(){
  vec3 N=normalize(axis),eye=normalize(cameraPosition-pos);
  if(dot(eye,N)<0.)N=-N;
  vec3 an=abs(N);
  vec3 T=an.x>an.y&&an.x>an.z?vec3(0,1,0):vec3(1,0,0);
  vec3 B=an.z>.7?vec3(0,1,0):vec3(0,0,1);
  vec2 q=vec2(dot(pos,T),dot(pos,B));
  vec3 map=texture2D(isik,lightUV).rgb;
  vec3 col;
  vec2 normalDetail;
  float rough=.8;
  if(materialId<.5 || materialId>3.5){
    vec2 uv=(q+vec2(an.x*1.28,.12))/1.8;
    col=texture2D(beton,uv).rgb*vec3(.88,.90,.94);
    normalDetail=(texture2D(betonN,uv).xy-.5)*2.75;
    float grain=texture2D(bims,q*.96).g;
    col*=.84+.36*grain;
    normalDetail+=(texture2D(bimsN,q*.96).xy-.5)*.36;
    rough=.63;
  }else if(materialId<1.5){
    vec2 uv=q/2.08;
    vec3 c=texture2D(zemin,uv).rgb;
    vec3 stains=texture2D(beton,q/3.4).rgb;
    col=vec3(.98,.97,.95)*(.19+.61*c.g)*(.61+.52*stains.g);
    normalDetail=(texture2D(zeminN,uv).xy-.5)*1.9;
    rough=.72;
  }else{
    bool brick=materialId>2.5;
    vec2 cell=vec2(brick?.20:.40,.20);
    vec2 stone=q/(brick?.65:1.22);
    vec3 pore=texture2D(bims,stone).rgb;
    vec2 grain=(texture2D(bimsN,stone).xy-.5)*2.;
    vec2 clayUV=q/.92;
    vec3 clay=texture2D(kil,clayUV).rgb;
    vec2 clayN=texture2D(kilN,clayUV).xy-.5;
    // Stagger bond in world space. Small irregularities follow the aggregate.
    vec2 a=q+vec2(.031,.0004)+.009*(pore.rg-.48)+.0013*grain;
    a.x+=mod(floor(a.y/cell.y),2.)*.5*cell.x;
    vec2 id=floor(a/cell);
    float v=hash(id);
    vec2 rel=(fract(a/cell)-.5)*cell;
    vec2 edge=cell*.5-abs(rel);
    float d=min(edge.x,edge.y);
    float aa=clamp(max(fwidth(q.x),fwidth(q.y)),.0001,.025);
    float gap=.0048+.0018*(v-.5);
    float face=smoothstep(gap-aa*.55,gap+.002+aa*.55,d);
    vec2 bevel=sign(rel)*(1.-smoothstep(vec2(gap),vec2(gap+.004+aa),edge));
    float cavity=1.-.32*(1.-smoothstep(.001,.010+aa,d));
    vec3 mortar=vec3(.64,.615,.57)*(.66+.71*pore.g);
    vec3 block;
    if(brick){
      float rib=tau*q.x/.012;
      float visible=1.-smoothstep(.002,.009,aa);
      float pattern=sin(rib+.075*grain.y);
      float relief=visible*pow(max(0.,pattern),3.);
      block=mix(vec3(.66,.275,.14),vec3(.89,.475,.285),v);
      block*=.64+.65*clay.r+.22*(pore.g-.5);
      block*=1.-.19*relief;
      normalDetail=clayN*2.+grain*.24-vec2(.42*visible*cos(rib),0.);
    }else{
      float porous=.58+.17*(v-.5)+.72*(pore.g-.45);
      block=vec3(.96,.959,.932)*porous;
      block*=1.-.26*(1.-smoothstep(.23,.395,pore.g));
      normalDetail=grain*1.36;
    }
    col=mix(mortar,block,face)*cavity;
    normalDetail=mix(grain*.68,normalDetail+bevel*.56,face);
  }
  vec3 n=normalize(N+normalDetail.x*T+normalDetail.y*B);
  vec3 sun=normalize(vec3(.44,-1.,.56));
  float day=map.g, occ=map.r, shadow=map.b;
  float diffuse=clamp(1.+dot(n-N,vec3(-.42,-.56,.65)),.55,1.38);
  float ambient=(.36+.80*day+.28*day*day)*(.22+.78*pow(occ,1.45));
  vec3 sky=mix(vec3(1.05,.90,.8),vec3(.91,.98,1.12),smoothstep(.03,.72,day));
  vec3 energy=ambient*sky*diffuse+shadow*vec3(1.62,1.39,1.05)*clamp(1.+dot(n-N,sun),.1,1.7);
  float spec=pow(max(0.,dot(n,normalize(sun+eye))),mix(85.,8.,rough));
  vec3 linear=pow(max(col,vec3(.001)),vec3(2.2))*energy*exposure;
  linear+=.11*shadow*spec;
  vec3 color=pow(linear/(.88+linear*.47),vec3(.4545));
  color=mix(color,vec3(.91,.87,.79),min(.10,.0023*distance(cameraPosition,pos)));
  gl_FragColor=vec4(color,1.);
}`;

export const skyFragment = `
uniform sampler2D horizon;
varying vec3 direction;
void main(){
  vec3 d=normalize(direction);
  vec2 uv=vec2(.5+atan(d.y,d.x)/6.2831853,.49+asin(clamp(d.z,-1.,1.))/2.6075);
  vec3 landscape=texture2D(horizon,vec2(uv.x,clamp(uv.y,.002,.998))).rgb;
  vec3 air=mix(vec3(1.,.97,.92),vec3(.59,.77,.98),smoothstep(.02,.65,d.z));
  vec3 c=mix(landscape*1.25,air,.22+.46*smoothstep(-.18,.38,d.z));
  gl_FragColor=vec4(c,1.);
}`;
