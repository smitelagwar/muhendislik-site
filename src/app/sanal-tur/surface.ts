import joints from "./joints.json";
import * as T from "three/src/Three.js";

const vertexShader = `
attribute vec4 tint;
attribute vec4 finish;
attribute vec3 light;
varying vec3 p, n, energy;
varying vec4 base, surface;
varying vec2 atlas;
void main(){
 p = (modelMatrix*vec4(position,1.)).xyz;
 n = normalize(mat3(modelMatrix)*normal);
 base = tint;
 surface = finish;
 energy = light;
 atlas = uv;
 gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;

// Local axes are the original CAD X, Y, Z (vertical). Light channels are visibility,
// indoor irradiance and daylight, sampled in the floor's own coordinates.
const fragmentShader = `
varying vec3 p, n, energy;
varying vec4 base, surface;
varying vec2 atlas;
uniform sampler2D plaster, oak, walnut, travertine, marble, linen, radiance;
uniform sampler2D wallN, oakN, walnutN, linenN, stoneN, panels, hillside;
uniform samplerCube roomMap;
uniform float hasRoom, dusk;
uniform vec4 mirrorPlane, openings[6];
uniform mat4 mirrorProjection;
uniform float reflecting;
uniform sampler2D reflection;
float seams(vec2 q, float thickness){
 vec2 a = abs(fract(q-.5)-.5);
 vec2 f = max(fwidth(q), vec2(.0001));
 vec2 c = smoothstep(vec2(0.), f+thickness,a);
 return mix(1.,min(c.x,c.y),clamp(thickness/min(f.x,f.y)*3.,0.,1.));
}
void main(){
 if(abs(p.z-.012)<.0003 || abs(p.z)<.0003){
  for(int i=0;i<6;i++){
   vec4 cut=openings[i];
   vec2 offset=p.xy-cut.xy;
   if(abs(dot(offset,cut.zw))<.234 && abs(dot(offset,vec2(-cut.w,cut.z)))<.284)discard;
  }
 }
 float separation=dot(mirrorPlane,vec4(p,1.));
 if(reflecting>.5 && separation<.014)discard;
 vec3 eye=normalize(cameraPosition-p);
 vec3 N=normalize(n);
 if(dot(N,eye)<0.) N=-N;
 vec3 axis=abs(N);
 vec2 st=axis.z>.65?p.xy:(axis.x>axis.y?p.yz:p.xz);
 vec3 c=base.rgb;
 float kind=floor(base.a*255.+.5);
 vec3 l=energy;
 if(atlas.x>0. && kind!=10. && kind<16.)l=texture2D(radiance,atlas).rgb;
 // Use CAD projections in metres for colour and tangent-space relief.
 vec2 bump=vec2(0.);
 vec3 tangent=axis.z>.65||axis.y>=axis.x?vec3(1.,0.,0.):vec3(0.,1.,0.);
 vec3 bitangent=axis.z>.65?vec3(0.,1.,0.):vec3(0.,0.,1.);
 if(kind==1.){
  c*=.909+.16*texture2D(plaster,st/1.75).r;
  bump=(texture2D(wallN,st/1.75).xy-.5)*.19;
 }
 if(kind==2.){
  vec2 q=st/3.45;
  c*=texture2D(oak,q).rgb*vec3(1.01,1.09,1.19);
  bump=(texture2D(oakN,q).xy-.5)*.81;
 }
 if(kind==3.){
  vec2 q=axis.z>.6?st/1.65:st.yx/1.65;
  c*=texture2D(walnut,q).rgb*1.29;
  bump=(texture2D(walnutN,q).xy-.5)*.69;
  if(axis.z<.6)bump=bump.yx;
 }
 if(kind==4.){
  vec2 q=st/vec2(1.2,.6);
  vec2 uv=st/2.7+fract(floor(q)*vec2(.357,.735));
  c*=.58+.51*texture2D(travertine,uv).rgb;
  c*=.76+.24*seams(q,.0022);
  bump=(texture2D(stoneN,uv).xy-.5)*.48;
 }
 if(kind==5.)c*=.676+.49*texture2D(marble,st/2.3).rgb;
 if(kind==15.){
  float brush=texture2D(linen,st*vec2(.11,3.)).r;
  float grain=texture2D(linen,st*vec2(.29,4.3)).r;
  c*=.878+.086*brush+.049*grain;
  bump.y=.011*(brush-.5);
 }
 // Dark marble, brushed lift doors, perforated clip-in modules and woven storage.
 if(kind==11.){
   vec2 q=mat2(.83,.55,-.55,.83)*st;
   vec3 stone=texture2D(marble,q*.53).rgb;
   float layer=texture2D(travertine,q*.31).x;
   float r=q.x*3.4+sin(q.y*3.)*.32+stone.g*1.6+layer*1.1;
   float vein=abs(sin(r));
   c=vec3(.102,.115,.139)+.21*pow(stone,vec3(3.))+.052*layer;
   c+=vec3(.43,.342,.214)*(1.-smoothstep(.0,.095,vein));
   c+=vec3(.22,.205,.19)*(1.-smoothstep(.0,.06,abs(sin(r*2.1+layer*3.))));
 }
 if(kind==12.){
   c*=.79+.18*sin(st.x*5.7)+.16*pow(abs(sin(st.x*4.)),8.)+.06*texture2D(linen,st*vec2(.4,3.)).g;
 }
 if(kind==13. && axis.z>.9 && atlas.x>0.){
   // Energy RG stores the phase of the 30 cm grid relative to the LED center.
   vec2 q=p.xy-.3*energy.rg;
   vec2 edge=.15-abs(mod(q+.15,.30)-.15);
   float d=min(edge.x,edge.y);
   float aa=max(fwidth(d),.0003);
   float seam=smoothstep(.001,.002+aa,d);
   float border=smoothstep(.009,.010+aa,d);
   vec2 uv=q/.006;
   float footprint=max(fwidth(uv.x),fwidth(uv.y));
   float dots=1.-smoothstep(.16,.27+min(.2,footprint*.32),length(fract(uv)-.5));
   float holes=mix(dots,.162,smoothstep(.28,.91,footprint));
   c*=mix(.38,1.,seam)*(1.-border*(.04+.73*holes));
 }
 if(kind==14.)c*=.68+.45*texture2D(linen,st/.36).r+.07*sin(st.y*510.);
 if(kind==6.||kind==7.){
  vec2 q=st/(kind==7.?.38:.21);
  float yarn=texture2D(linen,q).r;
  bump=(texture2D(linenN,q).xy-.5)*(kind==7.?.44:.23);
  c*=.873+.185*yarn;
  // Visible, antialiased cross weave at close viewing distances.
  vec2 weave=st*655.;
  vec2 visibility=1.-smoothstep(vec2(.14),vec2(.61),fwidth(weave));
  c*=1.+.047*dot(visibility,cos(weave*6.2831853));
  if(kind==7.) c*=.935+.032*cos(st.x*37.)*cos(st.y*37.)+.023*cos(st.y*348.);
 }
 N=normalize(N+tangent*bump.x+bitangent*bump.y);
 float ao=clamp(l.r,.0,1.);
 float shade=.40+.60*pow(ao,1.23);
 vec3 indirect=mix(vec3(.769,.762,.753),vec3(.425,.385,.38),dusk);
 vec3 glow=vec3(.416,.357,.293)*l.g*(1.+dusk*.49);
 vec3 sky=vec3(.54,.532,.51)*l.b*(1.-.935*dusk);
 vec3 illum=(indirect+glow+sky)*shade*(.983+.07*N.z+.032*N.x);
 vec3 reflected=reflect(-eye,N);
 float rim=pow(1.-clamp(dot(eye,N),0.,1.),4.);
 float gloss=1.-surface.r;
 vec3 env=mix(vec3(.32,.235,.18),vec3(.82,.79,.73),smoothstep(-.6,.6,reflected.z));
 if(hasRoom>.5 && (gloss>.25||surface.g>.05)){
   env=textureLod(roomMap,reflected,clamp(surface.r*6.8,0.,6.)).rgb;
 }
 float shine=gloss*gloss;
 if(kind==15.){
   // Satin steel has broad, vertical highlights.
   float band=smoothstep(.1,.85,abs(sin(3.*reflected.x+reflected.y)));
   float strip=sin(4.5*reflected.x+reflected.y*1.6);
   float shineBand=exp(-5.*strip*strip);
   env=env*(.59+.27*band)+(.17*shineBand+.09*reflected.z)*(1.-.63*dusk);
 }
 vec3 color=c*illum;
 color=mix(color,env,(.035+.27*rim)*shine);
 color=mix(color, c*(.30+.84*env+.18*rim)*(.69+.35*ao),surface.g);
 if(kind==6.)color+=.038*rim*illum;
 if(kind>=16. && kind<=21.){
  vec2 q=vec2(clamp(atlas.x,.006,.994),(21.-kind+clamp(atlas.y,.011,.989))/6.);
  // Limit mip depth so neighbouring displays never bleed into each other.
  vec2 pixel=q*vec2(1024.,3072.);
  float span=max(length(dFdx(pixel)),length(dFdy(pixel)));
  vec3 ink=textureLod(panels,q,clamp(log2(max(1.,span)),0.,3.)).rgb;
  color=ink+env*(.135+.18*rim)*(1.-ink.r);
 }
 if(kind==10.){
   color=texture2D(hillside,vec2(.58,.49)+atlas*vec2(.235,.264)).rgb;
   color=mix(color,env,.12);
 }
 if(kind==9.){
   color=mix(color,env.bgr,.45);
   if(reflecting<.5 && abs(separation)<.026){
    vec4 h=mirrorProjection*vec4(p,1.);
    color=texture2D(reflection,h.xy/h.w*.5+.5).rgb*vec3(.89,.93,.93)+.046;
   }
 }
 if(surface.a>.001)color=vec3(1.6,1.39,1.175);
 if(surface.b<.99)color=mix(color,env,.45)+.18;
 // Compress the brightest plaster and window highlights without clipping folds.
 vec3 excess=max(color-.816,vec3(0.));
 color=min(color,vec3(.816))+excess/(1.+4.4*excess);
 color=pow(max(color,vec3(0.)),vec3(1.028));
 gl_FragColor=vec4(color,surface.b);
}`;

export type AssetReader=(file:string)=>Promise<Response>;
export async function surfaces(read?:AssetReader) {
  const loader = new T.TextureLoader();
  const names = [
    "plaster",
    "oak",
    "walnut",
    "travertine",
    "marble",
    "linen",
    "radiance",
    "wallN", "oakN", "walnutN", "linenN", "stoneN", "panels", "hillside",
  ];
  const textures = await Promise.all(
    names.map(async (name, i) => {
      const file=(i>=6?name:i+1)+".webp";
      const blob=read?URL.createObjectURL(await (await read(file)).blob()):null;
      const map=await loader.loadAsync(blob??("/selvi/"+file+(i===6?"?shell=20":"")))
        .finally(()=>{if(blob)URL.revokeObjectURL(blob)});
      if (i !== 6) {
        map.wrapS = map.wrapT = T.RepeatWrapping;
        map.anisotropy = i < 6 ? 8 : 4;
      } else {
        map.flipY = false;
        map.generateMipmaps = false;
        map.minFilter = T.LinearFilter;
      }
      return [name, { value: map }] as const;
    }),
  );
  const dusk = { value: 0 };
  const mirrorPlane = { value: new T.Vector4(0, 0, 0, 100) };
  const mirrorProjection = { value: new T.Matrix4() };
  const reflecting = { value: 0 };
  const reflection = { value: null as T.Texture | null };
  const roomMap = { value: null as T.CubeTexture | null };
  const hasRoom = { value: 0 };
  const uniforms = {
    openings:{value:Array.from({length:6},()=>new T.Vector4(-100,-100,1,0))},
    roomMap,
    hasRoom,
    ...Object.fromEntries(textures),
    dusk,
    mirrorPlane,
    mirrorProjection,
    reflecting,
    reflection,
  };
  const materials = [false, true].map(
    (transparent) =>
      new T.ShaderMaterial({
        uniforms,
        vertexShader,
        fragmentShader,
        transparent,
        depthWrite: !transparent,
        side: T.DoubleSide,
        forceSinglePass: true,
      }),
  );
  return {
    materials,
    roomMap,
    hasRoom,
    hillside: textures.find(([name]) => name === "hillside")![1],
    dusk,
    mirrorPlane,
    mirrorProjection,
    reflecting,
    reflection,
    dispose() {
      textures.forEach(([, t]) => t.value.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

export async function binary(name: string, signal: AbortSignal, read?:AssetReader) {
  const res = read?await read(name+".bin"):await fetch("/selvi/" + name + ".bin", { signal });
  if (!res.ok || !res.body) throw Error(name);
  return new Response(
    res.body.pipeThrough(new DecompressionStream("gzip")),
  ).arrayBuffer();
}

// Two indexed meshes per zone, opaque then glass. The 24 byte vertex is stored
// column-wise before gzip to keep repeated colors, normals and positions compact.
export function decode(bytes: ArrayBuffer, materials: T.Material[], shell=false) {
  const header = new Uint32Array(bytes, 0, 4);
  const group = new T.Group();
  let start = 16;
  for (let pass = 0; pass < 2; pass++) {
    const count = header[pass * 2],
      length = header[pass * 2 + 1];
    if (!count) continue;
    const data = new Uint8Array(bytes, start, count * 24);
    const xyz = new Float32Array(count * 3),
      normals = new Int8Array(count * 3);
    const props = new Uint8Array(count * 11),
      uv = new Uint16Array(count * 2);
    for (let i = 0; i < count; i++) {
      for (let j = 0; j < 3; j++) {
        xyz[i * 3 + j] =
          (data[i + 2 * j * count] + 256 * data[i + (2 * j + 1) * count]) /
            1250 -
          2;
        normals[3 * i + j] = data[i + (j + 6) * count] - 128;
      }
      for (let j = 0; j < 11; j++)
        props[11 * i + j] = data[i + (9 + j) * count];
      for (let j = 0; j < 2; j++)
        uv[2 * i + j] =
          data[i + (20 + 2 * j) * count] + 256 * data[i + (21 + 2 * j) * count];
    }
    start += data.length;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(xyz, 3));
    g.setAttribute("normal", new T.BufferAttribute(normals, 3, true));
    g.setAttribute("uv", new T.BufferAttribute(uv, 2, true));
    const style = new T.InterleavedBuffer(props, 11);
    g.setAttribute("tint", new T.InterleavedBufferAttribute(style, 4, 0, true));
    g.setAttribute(
      "finish",
      new T.InterleavedBufferAttribute(style, 4, 4, true),
    );
    g.setAttribute(
      "light",
      new T.InterleavedBufferAttribute(style, 3, 8, true),
    );
    g.setIndex(new T.BufferAttribute(new Uint32Array(bytes, start, length), 1));
    start += length * 4;
    if(shell&&!pass){
      // Close millimetre gaps left between CAD wall ends and columns.
      for(const [first,length,axis,lo,hi] of joints){
        const seen=new Set<number>()
        for(let j=first*3;j<(first+length)*3;j++){
          const i=g.index!.array[j]*3+axis
          if(seen.has(i))continue
          seen.add(i);if(Math.abs(xyz[i]-lo)<.0006||Math.abs(xyz[i]-hi)<.0006){const end=xyz[i]<(lo+hi)/2?lo:hi;const target=Math.round(end*200)/200;if(Math.abs(target-end)<.0013)xyz[i]=Math.round((target+2)*1250)/1250-2}
        }
      }
    }
    group.add(new T.Mesh(g, materials[pass]));
  }
  return group;
}
