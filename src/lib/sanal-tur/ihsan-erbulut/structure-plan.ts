import * as Runtime from "three";
import type * as Full from "three/src/Three.js";
import type { Object3D, Material } from "three/src/Three.js";
import { readBytes } from "./details";
import type { Manifest } from "./manifest";

const { AmbientLight, Box3, BufferGeometry, Color, DirectionalLight, LoadingManager, EdgesGeometry, LineBasicMaterial,
  LineSegments, Mesh, MeshStandardMaterial, OrthographicCamera, Raycaster, Scene, Vector2, Vector3, WebGLRenderer,
  SRGBColorSpace } = Runtime as unknown as typeof Full;

type Orbit = {
  target: InstanceType<typeof Vector3>; enableRotate: boolean; enableDamping: boolean; enablePan: boolean;
  minZoom: number; maxZoom: number; dispose: () => void; update: () => void;
  addEventListener: (kind: "change", callback: () => void) => void;
};
interface Loader {
  setMeshoptDecoder(decoder: unknown): Loader;
  parseAsync(bytes: ArrayBuffer, path: string): Promise<{scene: Object3D}>;
}
// Runtime addon imports: static addon typings unnecessarily inject WebGPU into the existing CAD app.
/* eslint-disable @typescript-eslint/no-require-imports */
const OrbitControls: new (camera: InstanceType<typeof OrthographicCamera>, canvas: HTMLCanvasElement) => Orbit =
  require("three/addons/controls/OrbitControls.js").OrbitControls;
const GLTFLoader: new (manager: InstanceType<typeof LoadingManager>) => Loader =
  require("three/addons/loaders/GLTFLoader.js").GLTFLoader;
const decoder: unknown = require("three/addons/libs/meshopt_decoder.module.js").MeshoptDecoder;
/* eslint-enable @typescript-eslint/no-require-imports */

export const STRUCTURAL_LAYERS = ["beam","column","shear-wall","masonry","slab","stair"] as const;
export type Layer = typeof STRUCTURAL_LAYERS[number];
export type View = "iso" | "top";
export type Selected = { id?: string; title: string; type: Layer; x: number; z: number; y: number; widthM?: number; depthM?: number; minY: number };
export const layerLabels: Record<Layer,string> = {
  beam:"Kirişler", column:"Kolonlar", "shear-wall":"Perdeler", masonry:"Dolgu duvarlar", slab:"Döşemeler", stair:"Merdiven",
};
export const colors: Record<Layer,string> = {
  beam:"#bd6a37", column:"#487a73", "shear-wall":"#2d6a8a", masonry:"#88938d", slab:"#909ba2", stair:"#a77d5a",
};
export const initialLayers = () => new Set<Layer>(["beam","column","shear-wall","masonry","stair"]);

const kind = (s: unknown): s is Layer => typeof s==="string" && (STRUCTURAL_LAYERS as readonly string[]).includes(s);
const dimension = (d: unknown) => typeof d==="number" && Number.isFinite(d) && d>0 ? d : undefined;
function identify(node: Object3D) {
  for(let n: Object3D|null=node;n;n=n.parent){
    const d=n.userData;
    if(kind(d.karaLayer))return {layer:d.karaLayer as Layer,node:n};
  }
}

export async function createStructurePlan(canvas:HTMLCanvasElement, manifest:Manifest, signal:AbortSignal, selected:(v:Selected|null)=>void) {
  const renderer=new WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
  renderer.outputColorSpace=SRGBColorSpace;
  const scene=new Scene();scene.background=new Color("#e8eeec");
  const light=new DirectionalLight("#fff0d6",2.15);light.position.set(-8,18,9);
  scene.add(new AmbientLight("#d8e5ed",1.45),light);
  const camera=new OrthographicCamera(-15,15,10,-10,.1,290);
  const controls=new OrbitControls(camera,canvas);
  controls.enableDamping=false;controls.minZoom=.5;controls.maxZoom=10;
  const manager=new LoadingManager();
  manager.setURLModifier((url)=>{if(/^(blob|data):/.test(url))return url;throw Error("Haricî taşıyıcı kaynağı engellendi.");});
  const loader=new GLTFLoader(manager).setMeshoptDecoder(decoder);
  const materials=new Map<Layer,Material>(STRUCTURAL_LAYERS.map((m)=>[m,new MeshStandardMaterial({color:colors[m],roughness:.90})]));
  type ModelItem={mesh:InstanceType<typeof Mesh>;parent:Object3D;type:Layer};
  let frame=0, disposed=false, size=12, currentView:View="iso", focusedUnit="", model:Object3D|null=null, shown=initialLayers();
  const entries:ModelItem[]=[];
  const mark=new LineSegments(new BufferGeometry(),new LineBasicMaterial({color:"#291b11",depthTest:true}));
  mark.visible=false; mark.matrixAutoUpdate=false;
  scene.add(mark);
  let selection:ModelItem|undefined;
  const releaseModel=(root:Object3D|null)=>{
    if(!root)return;
    const library=new Set<Material>();
    root.traverse((o)=>{if(o instanceof Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])library.add(m);}});
    for(const m of library)m.dispose();
  };
  function draw(){frame=0;if(!disposed)renderer.render(scene,camera);}
  function request(){if(!frame&&!disposed)frame=requestAnimationFrame(draw);}
  function layout(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(w<20||h<20||disposed)return;
    const scale=w/h;
    camera.left=-size*Math.max(1,scale);camera.right=-camera.left;
    camera.top=size*Math.max(1,1/scale);camera.bottom=-camera.top;
    renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));renderer.setSize(w,h,false);
    camera.updateProjectionMatrix();request();
  }
  const observer=new ResizeObserver(layout);
  const cleanup=()=>{
    if(disposed)return;
    disposed=true;cancelAnimationFrame(frame);observer.disconnect();controls.dispose();releaseModel(model);
    for(const m of materials.values())m.dispose();
    mark.geometry.dispose();mark.material.dispose();renderer.dispose();
  };
  signal.addEventListener("abort",cleanup,{once:true});
  try{
    const bytes=await readBytes(manifest.assets.structure,signal);
    model=(await loader.parseAsync(bytes,"")).scene;
    if(signal.aborted){releaseModel(model);signal.throwIfAborted();}
    const authored=new Set<Material>();
    model.traverse((o)=>{
      if(!(o instanceof Mesh))return;
      for(const m of Array.isArray(o.material)?o.material:[o.material])authored.add(m);
      const item=identify(o);
      if(!item){o.visible=false;return;}
      entries.push({mesh:o,parent:item.node,type:item.layer});
      o.material=materials.get(item.layer)!;
      o.visible=shown.has(item.layer);
    });
    const maps=new Set<InstanceType<typeof Runtime.Texture>>();
    for(const m of authored){
      for(const z of Object.values(m))if(z instanceof Runtime.Texture)maps.add(z);
      m.dispose();
    }
    for(const t of maps){if(typeof ImageBitmap!=="undefined"&&t.image instanceof ImageBitmap)t.image.close();t.dispose();}
    if(!entries.some(x=>x.type==="beam")||!entries.some(x=>x.type==="masonry"))throw Error("Taşıyıcı model eksik.");
    scene.add(model);scene.updateMatrixWorld(true);
  }catch(e){cleanup();throw e;}
  const extent=new Box3().setFromObject(model);
  if(extent.isEmpty()){cleanup();throw Error("Taşıyıcı model boş.");}
  function retarget(unit:string,view:View){
    if(unit!==focusedUnit)clear();
    focusedUnit=unit;currentView=view;
    const b=new Box3();
    if(unit)for(const r of manifest.rooms)if(r.unit===unit)for(const o of r.roomOutline??[])for(const [x,z] of o.outer){
      b.expandByPoint(new Vector3(x,0,z));b.expandByPoint(new Vector3(x,2.9,z));
    }
    if(b.isEmpty())b.copy(extent);
    const c=b.getCenter(new Vector3()),v=b.getSize(new Vector3());
    size=Math.max(4,(view==="top"?Math.max(v.x,v.z)*.55:Math.hypot(v.x,v.z)*.50));
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(view==="top"&&h>0&&w/h>1.3)size=Math.max(v.z*.61,v.x/(w/h)*.57,4);
    camera.zoom=1;
    if(view==="top"){
      camera.up.set(0,0,-1);camera.position.set(c.x,c.y+70,c.z+.00001);
    }else{
      camera.up.set(0,1,0);camera.position.set(c.x+24,c.y+30,c.z+32);
    }
    controls.target.copy(c);controls.enableRotate=view==="iso";controls.update();layout();
  }
  function clear(){
    selection=undefined;mark.visible=false;selected(null);request();
  }
  function reveal(item:ModelItem, point:InstanceType<typeof Vector3>){
    selection=item;
    mark.geometry.dispose();
    const outline=new EdgesGeometry(item.mesh.geometry,20);
    mark.geometry=outline;mark.matrix.copy(item.mesh.matrixWorld);mark.matrixWorldNeedsUpdate=true;mark.visible=true;
    const p=item.parent.userData, bb=new Box3().setFromObject(item.parent);
    selected({id:typeof p.karaId==="string"?p.karaId:undefined,title:typeof p.karaLabel==="string"?p.karaLabel:layerLabels[item.type],type:item.type,
      x:point.x,y:point.y,z:point.z,minY:bb.min.y,widthM:dimension(p.karaWidthM),depthM:dimension(p.karaDepthM)});
    request();
  }
  controls.addEventListener("change",request);
  const ray=new Raycaster(),ndc=new Vector2();
  const at=new Vector2();
  canvas.addEventListener("pointerdown",(e)=>{at.set(e.clientX,e.clientY);},{signal});
  canvas.addEventListener("pointerup",(e)=>{
    if(!e.isPrimary||e.button!==0||at.distanceTo(new Vector2(e.clientX,e.clientY))>5)return;
    const r=canvas.getBoundingClientRect();
    ndc.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);
    ray.setFromCamera(ndc,camera);
    const meshes=entries.filter(o=>shown.has(o.type)&&o.mesh.visible).map(o=>o.mesh);
    const hit=ray.intersectObjects(meshes,false)[0];
    const item=hit?entries.find(o=>o.mesh===hit.object):undefined;
    if(!hit||!item){clear();return;}
    reveal(item,hit.point);
  },{signal});
  observer.observe(canvas);retarget("",currentView);request();
  return {
    ids:()=>Array.from(new Set(entries.filter(e=>["beam","column","shear-wall"].includes(e.type)&&/^[KSP][0-9]+$/.test(e.parent.userData.karaId)).map(e=>e.parent.userData.karaId as string))).sort((a,b)=>a.localeCompare(b,"tr",{numeric:true})),
    byId:(id:string)=>{
      const item=entries.find(e=>e.parent.userData.karaId===id);
      if(!item||!shown.has(item.type)){clear();return false;}
      const center=new Box3().setFromObject(item.mesh).getCenter(new Vector3());
      const delta=camera.position.clone().sub(controls.target);
      controls.target.copy(center);camera.position.copy(center).add(delta);
      size=Math.max(3.8,Math.min(size,8));camera.zoom=1;controls.update();layout();reveal(item,center);return true;
    },
    idLayer:(id:string)=>entries.find(e=>e.parent.userData.karaId===id)?.type,
    view:(view:View)=>retarget(focusedUnit,view),
    unit:(unit:string)=>retarget(unit,currentView),
    reset:()=>{clear();retarget("","iso");},
    layers:(layers:Set<Layer>)=>{
      shown=layers;for(const {mesh,type} of entries)mesh.visible=shown.has(type);
      if(selection&&!shown.has(selection.type))clear();request();
    },
  };
}
export type StructurePlan = Awaited<ReturnType<typeof createStructurePlan>>;
