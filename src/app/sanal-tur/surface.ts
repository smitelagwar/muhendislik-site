import * as T from "three/src/Three.js";

const vertexShader = `
attribute vec4 tint;
attribute vec4 finish;
attribute vec3 light;
varying vec3 p, n, energy;
varying vec4 base, surface;
varying vec2 atlas;
void main(){
 p = position;
 n = normal;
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
uniform float dusk;
uniform vec4 mirrorPlane;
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
 if(atlas.x>0. && kind!=10.)l=texture2D(radiance,atlas).rgb;
 if(kind==1.)c*=.6+.46*texture2D(plaster,st/2.).rgb;
 if(kind==2.)c*=texture2D(oak,st/2.9).rgb*1.12;
 if(kind==3.)c*=texture2D(walnut,st/1.8).rgb*1.22;
 if(kind==4.){
  c*=.55+.57*texture2D(travertine,st/2.7).rgb;
  c*=.79+.21*seams(st/vec2(1.2,.6),.003);
 }
 if(kind==5.)c*=.645+.43*texture2D(marble,st/2.3).rgb;
 if(kind==6.||kind==7.){
  c*=.925+.148*texture2D(linen,st/.22).ggg;
  if(kind==7.) c*=.94+.031*cos(st.x*34.)*cos(st.y*34.)+.021*cos(st.y*348.);
 }
 float ao=clamp(l.r,.0,1.);
 float shade=.46+.54*pow(ao,1.18);
 vec3 indirect=mix(vec3(.81,.79,.77),vec3(.43,.39,.40),dusk);
 vec3 glow=vec3(.394,.328,.251)*l.g*(1.+dusk*.48);
 vec3 sky=vec3(.39,.447,.496)*l.b*(1.-.91*dusk);
 vec3 illum=(indirect+glow+sky)*shade*(.98+.07*N.z+.035*N.x);
 vec3 reflected=reflect(-eye,N);
 float rim=pow(1.-max(dot(eye,N),0.),4.);
 float gloss=1.-surface.r;
 vec3 env=mix(vec3(.32,.235,.18),vec3(.82,.79,.73),smoothstep(-.6,.6,reflected.z));
 float stripe=pow(abs(dot(reflected,normalize(vec3(.35,-.90,.2)))),18.);
 vec3 color=c*illum;
 color+=env*(.12*gloss*rim+stripe*gloss*.18)*shade;
 color=mix(color, c*(env+.65*stripe+.26*rim)*(.9+.18*ao),surface.g*.85);
 if(kind==10.){float a=atlas.x;float y=atlas.y;color=mix(vec3(.91,.73,.54),vec3(.33,.55,.72),smoothstep(.3,.98,y)); for(int j=0;j<4;j++){float f=float(j);if(y<.46-f*.11+.106*cos(a*9.+f*1.7)+.032*sin(a*41.+f)+.009*sin(a*119.))color=mix(vec3(.47,.52,.56),vec3(.08,.19,.2),f*.33);}color+=vec3(.3,.24,.1)*(1.-smoothstep(.08,.087,length((atlas-vec2(.34,.64))*vec2(1.72,1.))));}
 if(kind==9.){
   color=mix(color,env.bgr,.45);
   if(reflecting<.5 && abs(separation)<.026){
    vec4 h=mirrorProjection*vec4(p,1.);
    color=texture2D(reflection,h.xy/h.w*.5+.5).rgb*vec3(.89,.93,.93)+.046;
   }
 }
 if(surface.a>.001)color=vec3(1.,.95,.84);
 if(surface.b<.99)color=mix(color,env,.45)+.18;
 color=pow(max(color,vec3(0.)),vec3(1.04));
 gl_FragColor=vec4(color,surface.b);
}`;

export async function surfaces() {
  const loader = new T.TextureLoader();
  const names = [
    "plaster",
    "oak",
    "walnut",
    "travertine",
    "marble",
    "linen",
    "radiance",
  ];
  const textures = await Promise.all(
    names.map(async (name, i) => {
      const map = await loader.loadAsync(
        "/selvi/" + (i === 6 ? "radiance" : i + 1) + ".webp",
      );
      if (i !== 6) {
        map.wrapS = map.wrapT = T.RepeatWrapping;
        map.anisotropy = 4;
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
  const uniforms = {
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

export async function binary(name: string, signal: AbortSignal) {
  const res = await fetch("/selvi/" + name + ".bin", { signal });
  if (!res.ok || !res.body) throw Error(name);
  return new Response(
    res.body.pipeThrough(new DecompressionStream("gzip")),
  ).arrayBuffer();
}

// Two indexed meshes per zone, opaque then glass. The 24 byte vertex is stored
// column-wise before gzip to keep repeated colors, normals and positions compact.
export function decode(bytes: ArrayBuffer, materials: T.Material[]) {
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
    group.add(new T.Mesh(g, materials[pass]));
  }
  return group;
}
