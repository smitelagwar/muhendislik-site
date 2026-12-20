import * as ThreeRuntime from "three";
import type * as FullThree from "three/src/Three.js";
import type { Material, Object3D } from "three/src/Three.js";
import {
  ASSETS_BY_MODE, inPolygon, architectureWalker, walkStep,
  isInstalledLuminaire, type Asset, type ElectricalDevice, type Manifest, type Mode, type Obstacle, type Phase, type Point2, type Point3, type Room,
} from "./manifest";

const {
  ACESFilmicToneMapping, AmbientLight, Box3, BufferGeometry, Color, DirectionalLight, EquirectangularReflectionMapping, HemisphereLight, LineBasicMaterial, LineLoop,
  InstancedMesh, LoadingManager, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, Plane, PointLight, PMREMGenerator, PlaneGeometry, Quaternion, Raycaster, RingGeometry, Scene, ShaderMaterial, SpotLight, SRGBColorSpace, Texture, Vector2, Vector3, WebGLRenderer,
} = ThreeRuntime as unknown as typeof FullThree;

import { createControls, type KaraAction } from "./input";
import type { WalkPose } from "./view-link";
import { readBytes } from "./details";
import { loadLayout, mayPlace, offsetFootprint, polygonsConflict, saveLayout, type EditPose, type EditSelection } from "./edit";
import type { MeshStandardMaterial } from "three/src/Three.js";

export type SceneInspection = { id: string; label: string; layer: string; material: string; section?: string; surface: "finish" | "raw"; rawSoffit?: number };

interface KaraGltfLoader {
  setMeshoptDecoder(decoder: unknown): KaraGltfLoader;
  parseAsync(bytes: ArrayBuffer, resourcePath: string): Promise<{ scene: Object3D }>;
}

// Runtime only: the add-ons' upstream declaration graph imports global WebGPU
// context overloads for the whole Next project, although this viewer uses WebGL.
// The DOM/CAD project's existing global types must stay unchanged.
/* eslint-disable @typescript-eslint/no-require-imports */
const GLTFLoader: new (manager: InstanceType<typeof LoadingManager>) => KaraGltfLoader =
  require("three/addons/loaders/GLTFLoader.js").GLTFLoader;
const RoomEnvironment: new () => InstanceType<typeof Scene> & { dispose(): void } =
  require("three/addons/environments/RoomEnvironment.js").RoomEnvironment;
const MeshoptDecoder: unknown = require("three/addons/libs/meshopt_decoder.module.js").MeshoptDecoder;
/* eslint-enable @typescript-eslint/no-require-imports */

type Quality = "otomatik" | "akici" | "detayli";
type Facing = WalkPose;
type Events = {
  progress: (n: number) => void;
  frame: (facing: Facing) => void;
  failure: (message: string) => void;
  locked: (on: boolean) => void;
  lockUnavailable: () => void;
  measured: (fps: number | null) => void;
  inspection: (value: SceneInspection | null) => void;
  selection: (value: EditSelection | null, tip?: string) => void;
  action: (key: KaraAction) => void;
  hint: (reason: string) => void;
  boiler: (room:string|null)=>void;
};

const EYE = 1.64;
const TAU = Math.PI * 2;
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const wrapAngle = (n: number) => Math.atan2(Math.sin(n), Math.cos(n));

function disposeTree(root: Object3D) {
  const materials = new Set<Material>();
  const textures = new Set<InstanceType<typeof Texture>>();
  root.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    node.geometry.dispose();
    (Array.isArray(node.material) ? node.material : [node.material]).forEach((m) => materials.add(m));
  });
  for (const m of materials) {
    for (const value of Object.values(m)) if (value instanceof Texture) textures.add(value);
    m.dispose();
  }
  for (const t of textures) t.dispose();
}

export async function createWalk(
  canvas: HTMLCanvasElement,
  stick: HTMLDivElement,
  manifest: Manifest,
  mode: Mode,
  initial: Room,
  signal: AbortSignal,
  events: Events,
) {
  const scene = new Scene();
  const altMode = mode !== "normal";
  scene.background = new Color(altMode ? "#b1b6b7" : "#bcc7cf");
  const manager = new LoadingManager();
  manager.setURLModifier((url) => {
    if (url.startsWith("blob:") || url.startsWith("data:")) return url;
    throw Error("Sahne haricî kaynaktan veri yükleyemez.");
  });
  const loader = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
  const pendingSectors = new Map<string,Promise<void>>();
  const loadedSectors = new Set<string>();
  const furnishingRoots=new Set<Object3D>();
  let furnishingShown=true;
  const initialAssets: {name:string;asset:Asset}[] = ASSETS_BY_MODE[mode].flatMap((name) => {
    const asset = manifest.assets[name]; return asset ? [{name,asset}] : [];
  });
  const initialSector = mode === "normal" ? manifest.furnitureSectors?.[initial.unit] : undefined;
  if (initialSector) initialAssets.push({name:"sector-"+initial.unit,asset:initialSector});
  if (mode==="normal" && manifest.phaseLayers?.finish) initialAssets.push({name:"finished-devices",asset:manifest.phaseLayers.finish});
  const total = initialAssets.reduce((sum, item) => sum + item.asset.bytes, 0);
  const loaded = new Map<string, number>();
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = altMode ? 1.17 : 1.02;
  // V5 room optics: one cached, room-limited shadow pass. Touch/low quality use baked shading.
  const desktopOptics = mode==="normal" && !window.matchMedia("(pointer: coarse)").matches
    && renderer.capabilities.maxTextureSize >= 4096;
  renderer.shadowMap.enabled = desktopOptics;
  renderer.shadowMap.autoUpdate = false;
  function prepareOptics(root:Object3D, furnishing:boolean) {
    if(mode!=="normal")return;
    root.traverse((n)=>{
      if(!(n instanceof Mesh))return;
      const ms=(Array.isArray(n.material)?n.material:[n.material]) as MeshStandardMaterial[];
      const solid=ms.every(m=>!m.transparent || m.opacity>.86);
      n.receiveShadow=solid;
      // Glass, artwork papers, artificial silhouettes and floor shadow decals do not occlude the room.
      n.castShadow=solid && (furnishing || n.userData.karaLayer==="beam" || n.userData.karaLayer==="column");
      for(const m of ms){
        if (!m.isMeshStandardMaterial)continue;
        for(const t of [m.map,m.normalMap,m.roughnessMap]) if(t)t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
        if(m.name.startsWith("Cam ") && !m.userData.karaFresnel) {
          m.userData.karaFresnel=true; m.depthWrite=false; m.envMapIntensity=1.32;
          m.onBeforeCompile=shader=>{
            shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",
              "float skEdge=1.0-clamp(dot(normalize(normal),normalize(vViewPosition)),0.0,1.0);\n"+
              "diffuseColor.a=clamp(diffuseColor.a+0.32*pow(skEdge,3.0),0.0,0.48);\n#include <opaque_fragment>");
          };m.customProgramCacheKey=()=>"kara-v5-dielectric-glass";
        }
      }
    });
    renderer.shadowMap.needsUpdate=true;
  }
  const phaseScenes = new Map<Phase,Object3D>();
  const pendingLayers = new Map<Phase,Promise<Object3D>>();
  let rawBackdrop:Object3D|undefined, finishedBackdrop:Object3D|undefined, backdropPromise:Promise<Object3D>|undefined;
  // Only the bare shell is shared. The electrical tour never loads furniture sectors, and rough/slab never request finish textures.
  function ensureFinishedBackdrop(){
    if(finishedBackdrop)return Promise.resolve(finishedBackdrop);
    if(backdropPromise)return backdropPromise;
    const task=(async()=>{
      const bytes=await readBytes(manifest.assets.shell,signal);
      signal.throwIfAborted();const item=(await loader.parseAsync(bytes,"")).scene;
      try {
        signal.throwIfAborted();inspectLayer(item);await applyBakes(item,true);signal.throwIfAborted();
        if(disposed)throw Error("Tur kapandı.");
        item.visible=false;scene.add(item);finishedBackdrop=item;return item;
      }catch(e){disposeTree(item);throw e;}
    })();
    backdropPromise=task;
    void task.catch(()=>{if(backdropPromise===task)backdropPromise=undefined;});
    return task;
  }
  const imageCache = new Map<string,Promise<InstanceType<typeof Texture>>>();
  const imageBitmaps = new Set<ImageBitmap>();
  let phase: Phase = "rough";
  let phaseGeneration = 0;
  let environmentTarget: ReturnType<InstanceType<typeof PMREMGenerator>["fromScene"]> | undefined;
  let disposed = false;
  let frame = 0;
  let reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const proposal=mode==="normal"?manifest.furnitureVariant:undefined;
  const proposedObstacles=new Map(proposal?.changes.map(s=>[s.id,s.footprint])??[]);
  let proposalActive=false, viewpointLock=false;
  let obstacles: Obstacle[] = mode === "normal" ? manifest.obstacles : [];
  const canStand = architectureWalker(manifest.triangles);
  const bareStand = canStand;
  const fences = manifest.doorFences ?? [];
  const opts = { signal };
  const resize = new ResizeObserver(() => reflow());
  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    resize.disconnect();
    disposeTree(scene);
    environmentTarget?.dispose();
    for (const bmp of imageBitmaps) bmp.close();
    renderer.dispose();
  };
  signal.addEventListener("abort", cleanup, { once: true });
  const primaryMaterials = new Map<Material, Map<string, MeshStandardMaterial>>();
  const baked = new Set<MeshStandardMaterial>();
  function uvTexture(file: string, linear = false) {
    const existing=imageCache.get(file); if(existing) return existing;
    const promise=(async()=>{
      const buf=await readBytes(manifest.lightmaps![file],signal);
      const bmp=await createImageBitmap(new Blob([buf],{type:"image/webp"}),{colorSpaceConversion:"none",premultiplyAlpha:"none"});
      if(signal.aborted){bmp.close(); signal.throwIfAborted();}
      imageBitmaps.add(bmp);
      const tex=new Texture(bmp); if(!linear)tex.colorSpace=SRGBColorSpace;
      tex.flipY=false;tex.channel=1;tex.needsUpdate=true;
      signal.addEventListener("abort",()=>tex.dispose(),{once:true});
      return tex;
    })();
    imageCache.set(file,promise);return promise;
  }
  async function applyBakes(root: Object3D, finished = mode==="normal") {
    const meshes: {node:InstanceType<typeof Mesh>;file:string;aoFile?:string}[]=[];
    root.traverse((node)=>{
      const file=node.userData.karaLightmap;
      if(!(node instanceof Mesh)||typeof file!=="string"||!manifest.lightmaps?.[file]||!node.geometry.getAttribute("uv1"))return;
      const authored=typeof node.userData.karaAO==="string"?node.userData.karaAO:file.replace(/^sk-finish-/,"sk-ao-");
      const aoFile=finished&&/^sk-ao-/.test(authored)&&manifest.lightmaps?.[authored]?authored:undefined;
      meshes.push({node,file,aoFile});
    });
    await Promise.all(meshes.map(async({node,file,aoFile})=>{
      const [tex,ao]=await Promise.all([uvTexture(file),aoFile?uvTexture(aoFile,true):undefined]);
      const bake=(material:Material)=>{
        if(!(material as MeshStandardMaterial).isMeshStandardMaterial)return material;
        const requestedMix=Math.max(.10,Math.min(1,Number(node.userData.karaBakeMix)||1));
        const paint=finished&&/kire[cç]|boya|tavan|al[cç][ıi]|paint/i.test(material.name);
        const cleanTile=finished&&/fayans|seramik|taş karo/i.test(material.name);
        // Original low-sample GI has plausible large corner shading but visible low-frequency blotches on ceramic.
        const mix=paint?Math.min(.19,requestedMix):cleanTile?Math.min(.29,requestedMix):requestedMix;
        const gain=Math.max(.65,Math.min(1.52,Number(node.userData.karaLightmapGain??node.userData.karaLightmapIntensity)||1.07));
        const aoPower=clamp(Number(node.userData.karaAOStrength)||(paint ? .31 : .38),.24,.72);
        const key=file+":"+(mix*gain).toFixed(2)+":"+String(aoFile??"")+":"+(ao?aoPower.toFixed(2):"");
        let files=primaryMaterials.get(material);
        if(!files){files=new Map();primaryMaterials.set(material,files);}
        const existing=files.get(key);if(existing)return existing;
        const clone=(material as MeshStandardMaterial).clone();
        clone.lightMap=tex;
        if(paint&&clone.normalMap)clone.normalScale.multiplyScalar(.44);
        clone.lightMapIntensity=mix*gain;
        clone.userData.karaDayLightmap=clone.lightMapIntensity;
        const satinFloor=finished&&/parke|oak floor/i.test(material.name);
        if(ao||satinFloor){
          // Baked visibility changes diffuse illumination, not roughness, specular or emission.
          // Use the exact same authored UV1 and do not apply a second sRGB transfer.
          clone.onBeforeCompile=(shader)=>{
            if(satinFloor) shader.fragmentShader=shader.fragmentShader.replace("<roughnessmap_fragment>",
              "<roughnessmap_fragment>\nroughnessFactor = max(roughnessFactor, 0.47);");
            if(!ao)return;
            shader.uniforms.karaVisibility={value:ao};shader.uniforms.karaVisibilityStrength={value:aoPower};
            shader.fragmentShader="uniform sampler2D karaVisibility;\nuniform float karaVisibilityStrength;\n"+shader.fragmentShader;
            shader.fragmentShader=shader.fragmentShader.replace(
              "vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;",
              "vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;\n"+
              "float karaAO = texture2D(karaVisibility, vLightMapUv).r;\n"+
              "totalDiffuse *= mix(1.0, clamp(karaAO, 0.16, 1.0), karaVisibilityStrength);"
            );
          };
          clone.customProgramCacheKey=()=>"kara-shell-pbr-r3:"+(ao?"ao":"unbaked")+":"+(satinFloor?"satin":"base");
        }
        files.set(key,clone);baked.add(clone);return clone;
      };
      node.material=Array.isArray(node.material)?node.material.map(bake):bake(node.material);
    }));
  }
  // Same-origin byte verification starts for the essential mode textures in parallel
  // with GLB download/parse, rather than adding a second network round trip.
  for(const file of Object.keys(manifest.lightmaps??{})){
    const normal=file.startsWith("sk-finish-")||file.startsWith("sk-ao-");
    if((mode==="normal"&&normal)||(mode!=="normal"&&file.startsWith("sk-site-"))){
      void uvTexture(file,file.startsWith("sk-ao-")).catch(()=>{});
    }
  }
  const earlyHorizon=manifest.horizon?readBytes(manifest.horizon,signal).catch(()=>null):null;
  function inspectLayer(layer: Object3D) {
    let meshes = 0;
    layer.traverse((o) => { if (o instanceof Mesh && o.geometry.getAttribute("position")?.count > 2) meshes++; });
    if (!meshes || new Box3().setFromObject(layer).isEmpty()) throw Error("Sahne katmanı boş.");
  }
  try {
    await Promise.all(initialAssets.map(async ({name,asset}) => {
      const bytes = await readBytes(asset, signal, (n) => {
        loaded.set(name, n);
        events.progress(Math.floor(94 * [...loaded.values()].reduce((a, b) => a + b, 0) / total));
      });
      signal.throwIfAborted();
      const { scene: layer } = await loader.parseAsync(bytes, "");
      if (signal.aborted || disposed) {
        disposeTree(layer);
        signal.throwIfAborted();
        return;
      }
      try {
        inspectLayer(layer);
        await applyBakes(layer);
        prepareOptics(layer,name==="furniture"||name.startsWith("sector-"));
        signal.throwIfAborted();
        scene.add(layer);
        if(name==="furniture"||name.startsWith("sector-"))furnishingRoots.add(layer);
        if (name === "structure"&&mode==="elektrik"){rawBackdrop=layer;canvas.dataset.karaElectricBackdrop="raw";}
        if (name === "electrical") phaseScenes.set("rough",layer);
        if (name.startsWith("sector-")) loadedSectors.add(name.slice(7));
      } catch (e) {
        disposeTree(layer);
        throw e;
      }
    }));
  } catch (e) {
    cleanup();
    throw e;
  }
  signal.throwIfAborted();

  const hasBake = baked.size > 0;
  const dayFill = hasBake ? (altMode ? 1.23 : .48) : altMode ? 2.3 : .82;
  const daySun = hasBake ? (altMode ? 1.11 : .27) : altMode ? 1.6 : .57;
  const ambient = new HemisphereLight("#d4e6fb", "#b0a396", dayFill);
  const sun = new DirectionalLight("#ffead4", daySun);
  sun.position.set(-7, 8, 4);
  scene.add(ambient, sun);
  if (!altMode) {
    // Local neutral fill/reflections: no HDR fetch or changing the authored material color.
    const studio = new RoomEnvironment();
    const pmrem = new PMREMGenerator(renderer);
    environmentTarget = pmrem.fromScene(studio, .035, .1, 100);
    studio.dispose();
    pmrem.dispose();
    scene.environment = environmentTarget.texture;
    scene.environmentIntensity = hasBake ? .34 : (altMode ? .92 : .53);
    const fill = new DirectionalLight("#e0e9ff", hasBake ? .12 : .18);
    fill.position.set(5, 4, -5);
    scene.add(fill, new AmbientLight("#fff3e7", hasBake ? .04 : .085));
  }

  let horizon: InstanceType<typeof Texture> | undefined;
  if (manifest.horizon) {
    try {
      const bytes = await earlyHorizon;
      if(!bytes)throw Error("Çevre görüntüsü yüklenemedi.");
      const bmp = await createImageBitmap(new Blob([bytes],{type:"image/webp"}),{imageOrientation:"flipY"});
      if(signal.aborted) {bmp.close();signal.throwIfAborted();}
      imageBitmaps.add(bmp);
      horizon = new Texture(bmp);
      horizon.mapping = EquirectangularReflectionMapping;
      horizon.flipY = false; // ImageBitmap already flipped on decode; UV1 atlases never flip.
      horizon.colorSpace = SRGBColorSpace;
      horizon.needsUpdate = true;
      scene.background = horizon;
      scene.backgroundIntensity = mode==="normal"?1.07:.92;
      signal.addEventListener("abort",() => horizon?.dispose(),{once:true});
    } catch (e) {
      if(signal.aborted) throw e;
      // A separately verified horizon must not make the whole floor unusable.
    }
  }
  const hallFixtures = mode==="normal" ? (manifest.electrical.devices??[]).filter(d=>isInstalledLuminaire(d)&&manifest.rooms.find(r=>r.id===d.roomId)?.unit==="ortak") : [];
  const hallFills = hallFixtures.slice(0,3).map(d=>{const l=new PointLight("#fff1dc",0,4,2);l.position.fromArray(d.position);l.position.y-=.065;scene.add(l);return l;});
  let hallMix=0,hallX=1000,hallZ=1000;
  const windowLights=mode==="normal"?manifest.roomLighting:undefined;
  const nightFixtures=new Map<string,ElectricalDevice[]>();
  if(mode==="normal")for(const d of manifest.electrical?.devices??[]){
    if(!d.roomId || !isInstalledLuminaire(d))continue;
    const v=nightFixtures.get(d.roomId)??[];v.push(d);nightFixtures.set(d.roomId,v);
  }
  const windowLight=mode==="normal"&&(Object.keys(windowLights??{}).length||nightFixtures.size)?
    new SpotLight("#e9efff",0,7,1.00,.92,2):undefined;
  if(windowLight){
    windowLight.castShadow=desktopOptics;
    windowLight.shadow.mapSize.set(1024,1024);
    windowLight.shadow.radius=2.3;windowLight.shadow.bias=-.00028;windowLight.shadow.normalBias=.017;
    windowLight.shadow.camera.near=.09; windowLight.shadow.camera.far=10;
    signal.addEventListener("abort",()=>windowLight.shadow.dispose(),{once:true});
  }
  let currentWindowRoom="", windowMix=0, windowEnergy=0;
  if(windowLight) scene.add(windowLight,windowLight.target);
  const skyDay = new Color(altMode ? "#b1b6b7" : "#bcc7cf"), skyNight = new Color("#1c273c");
  const eye = new PerspectiveCamera(63, 1, .035, 150);
  const euler = eye.rotation;
  euler.order = "YXZ";
  const aim = new Vector3();
  let feet: Point2 = [initial.spawn[0], initial.spawn[2]];
  let groundY = initial.spawn[1], floorY = initial.spawn[1], yaw = 0, pitch = 0, targetYaw = 0, targetPitch = 0;
  let speed = 1;
  let paused = false, invalidated = true;
  let quality: Quality = "otomatik", scale = 1, last = performance.now(), nextReport = 0;
  let slowFrames = 0, recoverFrames = 0;
  let sampleStart = 0, framesDrawn = 0, smoothed = 0, forceUntil = 0, measuring = false;
  let night = false, dusk = 0, lastPick = 0, previousPick = "";
  const ray = new Raycaster(), center = new Vector2();
  const floorPlane = new Plane(new Vector3(0,1,0),0);
  const scratch = new Vector3(), worldUp = new Vector3(0,1,0);
  const ring = new Mesh(new RingGeometry(.095,.113,36),new MeshBasicMaterial({ color:"#ddff70", transparent:true, opacity:.87, depthTest:true, depthWrite:false }));
  ring.visible = false;
  scene.add(ring);
  type Editable = { unit:string; object: Object3D; obstacle: Obstacle; label: string; world: InstanceType<typeof Vector3>; quaternion: InstanceType<typeof Quaternion> };
  const catalogue = new Map<string,Editable>();
  const shadows = new Map<string,{mesh:InstanceType<typeof InstancedMesh>;slot:number}>();
  const shadeMatrix = new Matrix4();
  const shadeGeo = new PlaneGeometry();
  const shadeMat = new ShaderMaterial({
    uniforms:{karaStampGain:{value:desktopOptics?.16:.23}}, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1,
    vertexShader:'varying vec2 q; void main(){q=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:'uniform float karaStampGain; varying vec2 q; void main(){vec2 edge=max(abs(q)-vec2(.54),0.);float fade=1.-smoothstep(.02,.48,length(edge));gl_FragColor=vec4(.055,.039,.023,karaStampGain*fade);}',
  });
  const shadeOrientation = new Quaternion().setFromAxisAngle(new Vector3(1,0,0), -Math.PI/2);
  signal.addEventListener("abort",()=>{shadeGeo.dispose();shadeMat.dispose();},{once:true});
  const footprintPreview = new LineLoop(new BufferGeometry(),new LineBasicMaterial({ color:"#cfff70", transparent:true, opacity:.98 }));
  footprintPreview.visible = false;
  scene.add(footprintPreview);
  signal.addEventListener("abort",() => { footprintPreview.geometry.dispose(); footprintPreview.material.dispose(); },{once:true});
  let nextPreview = 0;
  scene.updateMatrixWorld(true);
  function registerItems(root:Object3D, unit:string) {
    const fresh: Editable[]=[];
    if (mode === "normal") root.traverse((n) => {
    if (n.userData.karaEditable !== true || typeof n.userData.karaItemId !== "string") return;
    const item = manifest.obstacles.find((o) => o.id === n.userData.karaItemId);
    if (item) {
      const value={ unit,object:n, obstacle:item, label: typeof n.userData.karaLabel === "string" ? n.userData.karaLabel : item.id,
        world:n.getWorldPosition(new Vector3()), quaternion:n.quaternion.clone() };
      catalogue.set(item.id,value); fresh.push(value);
    }
    });
    if(fresh.length){
      const stamps=new InstancedMesh(shadeGeo,shadeMat,fresh.length);stamps.raycast=()=>{};stamps.frustumCulled=false;
      stamps.renderOrder=-1;scene.add(stamps);furnishingRoots.add(stamps);stamps.visible=furnishingShown;
      fresh.forEach((item,slot)=>{shadows.set(item.obstacle.id,{mesh:stamps,slot});stamp(item);});
      signal.addEventListener("abort",()=>stamps.dispose(),{once:true});
    }
  }
  registerItems(scene,initial.unit);
  const layout = new Map<string,EditPose>();
  const saved = mode === "normal" ? loadLayout(manifest.layoutRevision ?? manifest.revision) : [];
  const parked = new Map(saved.map((p) => [p.id,p]));
  type EditChange={id:string;before?:EditPose;after?:EditPose};
  const history:EditChange[][]=[],future:EditChange[][]=[];
  let editOn = false, selected: string | undefined, holding = false, rotation = 0;
  const floorOutline = (item: Editable, pose: EditPose) =>
    offsetFootprint(item.obstacle.footprint,[item.world.x,item.world.z],pose);
  function editedObstacles() {
    obstacles = manifest.obstacles.map((obstacle) => {
      const pose = layout.get(obstacle.id), item = catalogue.get(obstacle.id);
      if(pose&&item)return {id:obstacle.id,footprint:floorOutline(item,pose)};
      const proposed=proposalActive?proposedObstacles.get(obstacle.id):undefined;
      return proposed?{id:obstacle.id,footprint:proposed}:obstacle;
    });
  }
  function transform(item: Editable, next?: EditPose) {
    const world = new Vector3(next?.x ?? item.world.x,item.world.y,next?.z ?? item.world.z);
    item.object.position.copy(item.object.parent?.worldToLocal(world) ?? world);
    item.object.quaternion.copy(item.quaternion);
    if (next?.rotation) item.object.quaternion.premultiply(new Quaternion().setFromAxisAngle(worldUp,next.rotation));
    item.object.updateMatrixWorld(true);
    stamp(item,next);renderer.shadowMap.needsUpdate=true;
  }
  function setLayoutVariant(enabled:boolean){
    if(!proposal||editOn||enabled===proposalActive)return false;
    if(proposal.changes.some(v=>!catalogue.has(v.id)||layout.has(v.id)||parked.has(v.id))) {
      events.hint("Öneri kişisel eşya düzenini değiştirmez. Önce kaynak konumunu geri getir.");return false;
    }
    proposalActive=enabled;editedObstacles();
    for(const v of proposal.changes){
      const item=catalogue.get(v.id)!;
      transform(item,enabled?{id:v.id,x:item.world.x+v.offset[0],z:item.world.z+v.offset[2],rotation:0}:undefined);
    }
    canvas.dataset.karaViewOnly=String(viewpointLock);
    invalidated=true;forceUntil=performance.now()+550;
    return true;
  }
  function stamp(item: Editable, next?: EditPose) {
    const info=shadows.get(item.obstacle.id);
    if(!info)return;
    const ox=item.obstacle.footprint.map(p=>p[0]),oz=item.obstacle.footprint.map(p=>p[1]);
    const center=(Math.max(...ox)+Math.min(...ox))/2,depth=(Math.max(...oz)+Math.min(...oz))/2;
    const dx=center-item.world.x,dz=depth-item.world.z, a=next?.rotation??0;
    const point=new Vector3((next?.x??item.world.x)+dx*Math.cos(a)+dz*Math.sin(a),.018,
      (next?.z??item.world.z)-dx*Math.sin(a)+dz*Math.cos(a));
    const quat=new Quaternion().setFromAxisAngle(worldUp,a).multiply(shadeOrientation);
    const scale=new Vector3(Math.max(...ox)-Math.min(...ox)+.15,Math.max(...oz)-Math.min(...oz)+.15,1);
    info.mesh.setMatrixAt(info.slot,shadeMatrix.compose(point,quat,scale));
    info.mesh.instanceMatrix.needsUpdate=true;
  }
  function updateLocal() {
    editedObstacles(); saveLayout(manifest.layoutRevision ?? manifest.revision,[...parked.values(),...layout.values()]);
    invalidated = true; forceUntil = performance.now() + 400;
  }
  function canPlaceItem(item:Editable,outline:Point2[]) {
    const center:Point2=[outline.reduce((v,p)=>v+p[0],0)/outline.length,outline.reduce((v,p)=>v+p[1],0)/outline.length];
    if(sectorOf(center)!==item.unit||outline.some(p=>{const unit=sectorOf(p);return unit&&unit!==item.unit;}))return false;
    return mayPlace(item.obstacle.id,outline,bareStand,obstacles,fences);
  }
  function saveEdit(pose: EditPose, record = true) {
    const item = catalogue.get(pose.id);
    if (!item) return false;
    const outline = floorOutline(item,pose);
    if (!canPlaceItem(item,outline)) return false;
    const previous = layout.get(pose.id);
    layout.set(pose.id,pose);
    editedObstacles();
    if(record){history.push([{id:pose.id,before:previous,after:pose}]);future.length=0;}
    parked.delete(pose.id);
    transform(item,pose);
    updateLocal();
    return true;
  }
  function ensureSector(unit: string): Promise<void> {
    const spec = mode === "normal" ? manifest.furnitureSectors?.[unit] : undefined;
    if (!spec || loadedSectors.has(unit)) return Promise.resolve();
    const existing = pendingSectors.get(unit);
    if (existing) return existing;
    const task = (async () => {
      const bytes = await readBytes(spec,signal);
      const { scene: layer } = await loader.parseAsync(bytes,"");
      try {
        signal.throwIfAborted();
        inspectLayer(layer);
        prepareOptics(layer,true); scene.add(layer); furnishingRoots.add(layer); layer.visible=furnishingShown; scene.updateMatrixWorld(true); registerItems(layer,unit);
        loadedSectors.add(unit);
        for (const item of parked.values()) if (catalogue.has(item.id) && !layout.has(item.id)) saveEdit(item,false);
        invalidated = true; forceUntil = performance.now()+400;
      } catch(e) {disposeTree(layer);throw e;}
    })();
    pendingSectors.set(unit,task);
    void task.catch(()=>{}).finally(()=>pendingSectors.delete(unit));
    return task;
  }
  const unitOutlines = manifest.rooms.flatMap((r) => (r.roomOutline??[]).map((a) => ({
    unit:r.unit,room:r.id,outer:a.outer,holes:a.holes,
    minX:Math.min(...a.outer.map((p)=>p[0])),maxX:Math.max(...a.outer.map((p)=>p[0])),
    minZ:Math.min(...a.outer.map((p)=>p[1])),maxZ:Math.max(...a.outer.map((p)=>p[1])),
  })));
  const areaOf = ([x,z]: Point2) => unitOutlines.find((a)=>x>=a.minX&&x<=a.maxX&&z>=a.minZ&&z<=a.maxZ&&
    inPolygon([x,z],a.outer)&&!a.holes.some((h)=>inPolygon([x,z],h)));
  const sectorOf=(point:Point2)=>areaOf(point)?.unit;
  let nextWarm = performance.now() + 2200, pendingHint = "", pendingAt = 0;
  let lastWarmLocation: Point2 = [initial.spawn[0],initial.spawn[2]];
  function prefetchNear(now: number) {
    if (mode !== "normal" || paused || !manifest.furnitureSectors || now < nextWarm || pendingSectors.size ||
        Math.hypot(feet[0] - lastWarmLocation[0],feet[1] - lastWarmLocation[1]) < 1.0) return;
    nextWarm = now + 2700;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?:string } }).connection;
    if (connection?.saveData || connection?.effectiveType?.includes("2g")) return;
    const scored = Object.keys(manifest.furnitureSectors).filter((u) => !loadedSectors.has(u)).map((unit) => ({
      unit, distance: Math.min(...manifest.rooms.filter((r)=>r.unit===unit).map((r)=>Math.hypot(r.spawn[0]-feet[0],r.spawn[2]-feet[1]))),
    })).sort((a,b)=>a.distance-b.distance);
    const first = scored[0];
    if (first && first.distance <= 9) {
      lastWarmLocation = [...feet];
      void ensureSector(first.unit).catch(()=>{});
    }
  }
  function notifySelection(tip?: string) {
    const item = selected ? catalogue.get(selected) : undefined;
    events.selection(item && selected ? {id:selected,label:item.label,grabbing:holding} : null,tip);
  }
  function cancelHeld(clearSelection=true){
    const item=selected&&catalogue.get(selected);
    if(holding&&item)transform(item,layout.get(item.obstacle.id));
    holding=false;heldReach=undefined;footprintPreview.visible=false;
    if(clearSelection)selected=undefined;
    invalidated=true;
  }
  function rotateHeld(direction:number){
    if(!holding)return;
    rotation=(Math.round(rotation/(Math.PI/2))+direction)*Math.PI/2 % TAU;
    nextPreview=0;
    notifySelection(direction<0?"Eşya sağa 90° döndü.":"Eşya sola 90° döndü.");
  }
  function applyEditHistory(batch:EditChange[],reverse:boolean) {
    cancelHeld(false);
    for(const {id,before,after} of batch){
      const next=reverse?before:after;layout.delete(id);parked.delete(id);
      if(next)(catalogue.has(id)?layout:parked).set(id,next);
    }
    editedObstacles();
    for(const {id} of batch){const item=catalogue.get(id);if(item)transform(item,layout.get(id));}
    holding=false;updateLocal();return true;
  }
  function undo() {
    const batch=history.at(-1);
    if(!batch){notifySelection("Geri alınacak hareket yok.");return false;}
    if(!applyEditHistory(batch,true))return false;
    history.pop();future.push(batch);notifySelection("Son hareket geri alındı.");return true;
  }
  function redo() {
    const batch=future.at(-1);
    if(!batch){notifySelection("Yinelenecek hareket yok.");return false;}
    if(!applyEditHistory(batch,false))return false;
    future.pop();history.push(batch);notifySelection("Hareket yeniden uygulandı.");return true;
  }
  function resetItem(){
    const item=selected&&catalogue.get(selected);
    const before=selected&&layout.get(selected);
    if(!editOn||!item||!before){notifySelection("Seçili eşya pafta konumunda.");return false;}
    if([...layout].some(([id])=>id!==item.obstacle.id&&obstacles.some(o=>o.id===id&&polygonsConflict(o.footprint,item.obstacle.footprint)))){
      notifySelection("Önce pafta konumunu kapatan, taşıdığın diğer eşyayı kaldır.");return false;
    }
    const batch:EditChange[]=[{id:item.obstacle.id,before}];
    if(!applyEditHistory(batch,false))return false;
    history.push(batch);future.length=0;notifySelection("Eşya pafta konumuna döndü.");return true;
  }
  function resetLayout(){
    if(!editOn)return false;
    const batch:EditChange[]=[...layout,...parked].map(([id,before])=>({id,before}));
    if(!batch.length){notifySelection("Pafta yerleşimi zaten açık.");return false;}
    if(!applyEditHistory(batch,false))return false;
    history.push(batch);future.length=0;notifySelection("Kişisel yerleşim sıfırlandı. Geri alabilirsin.");return true;
  }
  function lookAt(point: Point3) {
    aim.fromArray(point).sub(eye.position);
    targetYaw = Math.atan2(-aim.x,-aim.z);
    targetPitch = clamp(Math.atan2(aim.y,Math.hypot(aim.x,aim.z)), -1.36, 1.36);
    invalidated = true;
  }
  function describe(pixel?: InstanceType<typeof Vector2>):SceneInspection|null {
    ray.setFromCamera(pixel??center,eye);
    const hits = ray.intersectObjects(scene.children,true);
    for (const hit of hits) {
      if (hit.distance > 7) break;
      let node: Object3D | null = hit.object;
      if (node === ring) continue;
      let hidden = false;
      for (let p: Object3D | null = node; p; p = p.parent) if (!p.visible) hidden = true;
      if (hidden) continue;
      while (node && node !== scene) {
        const d = node.userData;
        if (typeof d.karaLayer === "string" && ["beam","column","shear-wall","stair","slab","masonry"].includes(d.karaLayer)) {
          const id = typeof d.karaId === "string" ? d.karaId : node.name.match(/^[KSP][0-9]{2,5}/)?.[0] ?? "";
          const fallback: Record<string,string> = {beam:"Kiriş",column:"Kolon","shear-wall":"Perde",stair:"Merdiven",slab:"Döşeme",masonry:"Dolgu duvar"};
          const label = typeof d.karaLabel === "string" ? d.karaLabel : fallback[d.karaLayer];
          const section = typeof d.karaWidthM === "number" && typeof d.karaDepthM === "number" ?
            Math.round(d.karaWidthM * 100) + " × " + Math.round(d.karaDepthM * 100) + " cm" : undefined;
          if(mode==="normal"&&d.karaRole!=="structure-finish")return null;
          const surface=d.karaRole==="structure-finish"?"finish":"raw";
          const material=d.karaLayer==="masonry"?"Dolgu / kâgir":surface==="finish"?"Sıvalı betonarme yüzey":"Betonarme";
          const rawSoffit=typeof d.karaRawSoffitM==="number"&&Number.isFinite(d.karaRawSoffitM)?d.karaRawSoffitM:undefined;
          return {id,label,layer:d.karaLayer,material,section,surface,rawSoffit};
        }
        node = node.parent;
      }
      // Do not read IDs through a visible foreground surface.
      return null;
    }
    return null;
  }
  function editAction() {
    ray.setFromCamera(center,eye);
    if (holding && selected) {
      floorPlane.constant = -groundY;
      if (!placementPoint()) {
        notifySelection("Nişangâhı yakındaki zemine yönelt."); return;
      }
      if (!saveEdit({id:selected,x:scratch.x,z:scratch.z,rotation})) {
        notifySelection("Bırakılmadı: duvar, eşya veya kapı geçişiyle çakışıyor."); return;
      }
      holding = false; notifySelection("Yerleşim bu tarayıcıya kaydedildi."); return;
    }
    const first = ray.intersectObjects(scene.children,true).find((h) => {
      if(h.distance>5.2||!(h.object instanceof Mesh)||h.object===ring)return false;
      for(let o:Object3D|null=h.object;o;o=o.parent)if(!o.visible)return false;
      return true;
    });
    let node = first?.object as Object3D | null | undefined;
    while (node && !catalogue.has(node.userData.karaItemId)) node = node.parent;
    if (!node) { notifySelection("Taşınabilir bir eşyaya bak."); return; }
    selected = node.userData.karaItemId;
    if(!selected||catalogue.get(selected)?.unit!==sectorOf(feet)){selected=undefined;notifySelection("Yalnızca bulunduğun dairenin eşyaları düzenlenebilir.");return;}
    rotation = layout.get(selected)?.rotation ?? 0;
    holding = true; startReach(); notifySelection("Zemine bak ve E ile bırak; R ile yerleşim açısını değiştir.");
  }
  function pickStructure(point?: InstanceType<typeof Vector2>) {
    const result=describe(point);
    previousPick=result?.id||result?.label||"";
    events.inspection(result);
    return result;
  }
  let lastHover=0;
  canvas.addEventListener("pointermove",(e)=>{
    if(mode!=="santiye"||paused||document.pointerLockElement===canvas||e.pointerType!=="mouse"||e.buttons)return;
    const now=performance.now();if(now-lastHover<100)return;lastHover=now;
    const b=canvas.getBoundingClientRect();
    if(b.width&&b.height)pickStructure(new Vector2(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height));
  },opts);
  let clickTarget:Point2|undefined, pendingWheel=0, heldReach:number|undefined;
  function placementPoint() {
    ray.setFromCamera(center,eye);
    floorPlane.constant = -groundY;
    if(heldReach!==undefined){
      const d=ray.ray.direction, planar=Math.hypot(d.x,d.z);
      if(planar<.001)return false;
      scratch.set(feet[0]+heldReach*d.x/planar,groundY,feet[1]+heldReach*d.z/planar);
    }else if(!ray.ray.intersectPlane(floorPlane,scratch)||scratch.distanceTo(eye.position)>7)return false;
    // A valid footprint on the far side of a wall is not a reachable drop.
    const dx=scratch.x-feet[0],dz=scratch.z-feet[1],steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.035));
    for(let i=1;i<=steps;i++)if(!canStand([feet[0]+dx*i/steps,feet[1]+dz*i/steps]))return false;
    return true;
  }
  function startReach(){heldReach=undefined;}
  const controls = createControls({ signal, canvas, stick, editing:()=>editOn, locked:events.locked, unavailable:events.lockUnavailable,
    interrupt(){clickTarget=undefined;pendingWheel=0;},
    wheel(step){
      clickTarget=undefined;
      if(holding&&editOn){
        if(heldReach===undefined){
          heldReach=placementPoint()?Math.hypot(scratch.x-feet[0],scratch.z-feet[1]):1.6;
        }
        heldReach=clamp(heldReach+step*.23,.35,7);
        nextPreview=0;invalidated=true;return;
      }
      if(!viewpointLock) pendingWheel=clamp(pendingWheel+step*.23,-1.15,1.15);
    },
    travel(x,y){
      if(viewpointLock||holding||editOn||paused)return;
      const box=canvas.getBoundingClientRect();
      if(!box.width||!box.height)return;
      ray.setFromCamera(new Vector2(2*(x-box.left)/box.width-1,1-2*(y-box.top)/box.height),eye);
      const d=ray.ray.direction,reach=d.y<-.25?Math.min(5,EYE/-d.y):1.1;
      clickTarget=[feet[0]+d.x*reach,feet[1]+d.z*reach];pendingWheel=0;
    },
    turn(dy,dp) { targetYaw = (targetYaw + dy) % TAU; targetPitch = clamp(targetPitch + dp,-1.36,1.36); },
    action(key) {
      if(editOn&&(key==="rotate"||key==="rotateBack")){rotateHeld(key==="rotate"?-1:1);return;}
      if(editOn&&key==="cancelEdit"){cancelHeld();notifySelection("Seçim iptal edildi; kayıtlı yerleşim değişmedi.");return;}
      if (key === "undo" && editOn) { undo(); return; }
      if (key === "redo" && editOn) { redo(); return; }
      if (key === "inspect" && editOn) { editAction(); return; }
      if (key === "inspect" && (mode === "santiye" || mode === "normal" && manifest.structuralWitnesses)) { const item=pickStructure(); if(!item) events.hint("Nişangâhı yakındaki kiriş, perde veya duvara getir."); return; }
      events.action(key);
    },
  });
  let qaFov: number | undefined;
  let poseFov: number | undefined;
  let transition: { from: Point2; to: Point2; t: number; time: number } | undefined;
  let boilerPeek:{unit:string;room:Room;fridge:Object3D;wasVisible:boolean;saved:WalkPose}|null=null;
  function clearBoiler(restore:boolean){
    if(!boilerPeek)return;
    const p=boilerPeek;boilerPeek=null;p.fridge.visible=p.wasVisible;
    renderer.shadowMap.needsUpdate=true;invalidated=true;forceUntil=performance.now()+500;
    delete canvas.dataset.erbulutBoiler;events.boiler(null);if(restore)restoreCamera(p.room,p.saved);
  }
  function showBoiler(room:Room){
    if(boilerPeek){clearBoiler(true);return true;}
    if(mode!=="normal"||editOn||!furnishingShown||!/^d1[1-4]-mutfak$/.test(room.id))return false;
    const code:Record<string,[string,string]>={d11:["a93796","a9377b"],d12:["a937d6","a937c8"],d13:["a93688","a9367b"],d14:["a93647","a93621"]};
    const ids=code[room.unit];if(!ids)return false;
    const boiler=scene.getObjectByName("ie-"+room.unit+"-boiler-"+ids[0]), fridge=scene.getObjectByName("ie-"+room.unit+"-fridge-"+ids[1]);
    if(!boiler||!fridge||!fridge.visible)return false;
    scene.updateMatrixWorld(true);
    const target=new Box3().setFromObject(boiler).getCenter(new Vector3()), fc=new Box3().setFromObject(fridge).getCenter(new Vector3());
    const forward=fc.sub(target);forward.y=0;if(forward.lengthSq()<.001)return false;forward.normalize();
    let at:Point3|undefined;
    for(const reach of [1.18,1.40,.98,1.65,.84,1.82]){for(const side of [0,.16,-.16,.30,-.30]){
      const x=target.x+reach*forward.x+side*forward.z,z=target.z+reach*forward.z-side*forward.x;
      if(areaOf([x,z])?.room===room.id&&canStand([x,z])){at=[x,1.63,z];break;}
    }if(at)break;}
    if(!at)return false;
    const saved=snapshot();if(!go({...room,viewCamera:{position:at,target:[target.x,target.y,target.z],fov:56}},false))return false;
    boilerPeek={unit:room.unit,room,fridge,wasVisible:fridge.visible,saved};
    fridge.visible=false;renderer.shadowMap.needsUpdate=true;invalidated=true;canvas.dataset.erbulutBoiler=room.id;events.boiler(room.id);return true;
  }
  function go(room: Room, animate = false) {
    const proposed = room.viewCamera?.position;
    const exactCamera = proposed && canStand([proposed[0],proposed[2]]) && proposed[1] >= .95 && proposed[1] <= 2.2 ? proposed : undefined;
    const next: Point2 = exactCamera ? [exactCamera[0],exactCamera[2]] : [room.spawn[0], room.spawn[2]];
    if (!canStand(next)) return false;
    clearBoiler(false);
    if(selected){cancelHeld();notifySelection();}
    ring.visible=false; previousPick=""; events.inspection(null);
    viewpointLock=room.access==="viewpoint-only";
    canvas.dataset.karaViewOnly=String(viewpointLock);
    const dx = next[0] - feet[0], dz = next[1] - feet[1];
    const distance = Math.hypot(dx, dz);
    const straight = animate && !reduceMotion && distance > .15 && distance < 2.2 &&
      Math.abs(groundY - room.spawn[1]) < .025 &&
      Array.from({ length: Math.ceil(distance / .035) }, (_, i) => (i + 1) / Math.ceil(distance / .035))
        .every((a) => canStand([feet[0] + dx * a, feet[1] + dz * a]));
    transition = straight ? { from: feet, to: next, t: 0, time: .42 } : undefined;
    if (!transition) feet = next;
    // Arrival at a chosen room or camera is not a walk toward a neighboring unit.
    lastWarmLocation = [...next]; nextWarm = performance.now()+2700;
    floorY = room.spawn[1];
    groundY = exactCamera ? exactCamera[1] - EYE : floorY;
    poseFov = room.viewCamera?.fov && room.viewCamera.fov >= 35 && room.viewCamera.fov <= 85 ? room.viewCamera.fov : undefined;
    reflow();
    aim.fromArray(room.viewCamera?.target ?? room.lookAt).sub(eye.position.set(next[0], groundY + EYE, next[1]));
    targetYaw = Math.atan2(-aim.x, -aim.z);
    targetPitch = Math.atan2(aim.y, Math.hypot(aim.x, aim.z));
    if (!transition) { yaw = targetYaw; pitch = targetPitch; }
    invalidated = true;
    // A room picker can run inside the UI reporting throttle window. Force its next real frame and marker.
    nextReport=0;forceUntil=Math.max(forceUntil,performance.now()+480);
    controls.reset();
    return true;
  }

  const snapshot=():WalkPose=>({x:feet[0],z:feet[1],y:groundY+EYE,yaw,pitch,fov:eye.fov});
  function restoreCamera(room:Room,pose:WalkPose|null) {
    if(!pose||!canStand([pose.x,pose.z]))return false;
    const area=areaOf([pose.x,pose.z]);
    if(area&&area.room!==room.id)return false;
    feet=[pose.x,pose.z];groundY=pose.y-EYE;
    yaw=targetYaw=pose.yaw; pitch=targetPitch=pose.pitch; poseFov=pose.fov;
    transition=undefined; controls.reset(); lastWarmLocation=[...feet];
    reflow();view();nextReport=0;forceUntil=performance.now()+480;events.frame(snapshot());
    return true;
  }
  function reflow() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || disposed) return;
    const pixelBudget = quality === "akici" ? 1_200_000 : quality === "detayli" ? 3_250_000 : 2_050_000;
    const maxDpr = quality === "akici" ? 1.1 : quality === "detayli" ? 2 : 1.6;
    const shadowsOn=desktopOptics && quality!=="akici" && scale>=.76;
    if(renderer.shadowMap.enabled!==shadowsOn){
      renderer.shadowMap.enabled=shadowsOn;renderer.shadowMap.needsUpdate=true;
    }
    shadeMat.uniforms.karaStampGain.value=shadowsOn?.16:.23;
    canvas.dataset.karaShadows=shadowsOn?"cached":"baked";
    renderer.setPixelRatio(clamp(Math.min(devicePixelRatio, maxDpr, Math.sqrt(pixelBudget / (w * h))) * scale, .62, 2));
    renderer.setSize(w, h, false);
    eye.aspect = w / h;
    eye.fov = qaFov ?? (w < h ? Math.max(66,poseFov??75) : poseFov ?? 63);
    canvas.dataset.karaFov=String(eye.fov);
    eye.updateProjectionMatrix();
    invalidated = true;
  }

  function view() {
    eye.position.set(feet[0], groundY + EYE, feet[1]);
    euler.set(pitch, yaw, 0);
    if (ring.visible) ring.quaternion.copy(eye.quaternion);
    renderer.render(scene, eye);
    framesDrawn++;
    invalidated = false;
  }

  function tick(now: number) {
    if (disposed) return;
    frame = requestAnimationFrame(tick);
    const uncapped = (now - last) / 1000;
    const dt = clamp(uncapped, 0, .055);
    last = now;
    if (document.hidden) { sampleStart = 0; framesDrawn = 0; measuring = false; smoothed = 0; return; }
    let moving = false;
    if (transition && !paused) {
      transition.t += dt / transition.time;
      const progress = Math.min(1, transition.t);
      const smooth = progress * progress * (3 - 2 * progress);
      const { from, to } = transition;
      feet = [from[0] + (to[0] - from[0]) * smooth, from[1] + (to[1] - from[1]) * smooth];
      if (progress === 1) transition = undefined;
      moving = true;
    }
    if (!paused && !transition) {
      const {side,ahead,yaw:turning,rotation:swing,sprint} = controls.move();
      if(turning)targetYaw += turning*dt*1.75;
      if (swing && (!editOn || !holding)) targetYaw += swing * dt * 1.4;
      if (!viewpointLock && (side || ahead || clickTarget || pendingWheel)) {
        let dx=0,dz=0;
        if(side||ahead||pendingWheel) {
          clickTarget=undefined;
          const stride=(sprint?4.1:2.25)*speed*dt/Math.max(1,Math.hypot(side,ahead));
          const forward=ahead*stride+pendingWheel, lateral=side*stride;pendingWheel=0;
          const c=Math.cos(yaw), s=Math.sin(yaw);
          dx=lateral*c-forward*s;dz=-lateral*s-forward*c;
        }else if(clickTarget){
          dx=clickTarget[0]-feet[0];dz=clickTarget[1]-feet[1];
          const remain=Math.hypot(dx,dz), k=Math.min(1,dt*2*speed/Math.max(.001,remain));
          dx*=k;dz*=k;if(remain<=.035)clickTarget=undefined;
        }
        const next = walkStep(feet, dx,dz, canStand);
        if(clickTarget&&Math.hypot(feet[0]-next[0],feet[1]-next[1])<.0001)clickTarget=undefined;
        const unit = manifest.furnitureSectors ? sectorOf(next) : undefined;
        if (mode === "normal" && unit && manifest.furnitureSectors?.[unit] && !loadedSectors.has(unit)) {
          if (unit !== pendingHint) { pendingHint = unit; pendingAt = now; }
          if (now > pendingAt + 480 && pendingAt !== Infinity) { events.hint("Bu dairenin mobilyaları yükleniyor…"); pendingAt = Infinity; }
          if (!pendingSectors.has(unit)) void ensureSector(unit).catch(()=>events.hint("Daire dosyası yüklenemedi."));
        } else {
          pendingHint = ""; moving = next[0] !== feet[0] || next[1] !== feet[1]; feet = next;
          if(moving&&boilerPeek&&areaOf(feet)?.room!==boilerPeek.room.id)clearBoiler(false);
          if(moving&&editOn&&selected&&unit&&catalogue.get(selected)?.unit!==unit){cancelHeld();notifySelection("Daire değiştiği için eşya seçimi bırakıldı.");}
          if(moving)groundY+=(floorY-groundY)*Math.min(1,dt*4.0);
        }
      }
    }
    const dy = wrapAngle(targetYaw - yaw), dp = targetPitch - pitch;
    if (Math.abs(dy) > .0004 || Math.abs(dp) > .0004) {
      const mix = reduceMotion ? 1 : 1 - Math.exp(-24 * dt);
      yaw = (yaw + dy * mix) % TAU;
      pitch += dp * mix;
      moving = true;
    }
    if (moving && quality === "otomatik") {
      slowFrames = uncapped > .027 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      recoverFrames = uncapped < .0175 ? recoverFrames + 1 : 0;
      if (slowFrames >= 18 && scale > .66) {
        scale = Math.max(.65, scale - .14);
        slowFrames = 0;
        reflow();
      } else if (recoverFrames >= 210 && scale < .99) {
        scale = Math.min(1, scale + .08);
        recoverFrames = 0;
        reflow();
      }
    }
    if(hallFills.length||windowLight){
      const area=areaOf(feet);
      const wanted=area?.unit==="ortak"?1:0;
      if(wanted&&hallFills.length&&Math.hypot(feet[0]-hallX,feet[1]-hallZ)>.45){
        const nearest=hallFixtures.slice().sort((a,b)=>Math.hypot(a.position[0]-feet[0],a.position[2]-feet[1])-Math.hypot(b.position[0]-feet[0],b.position[2]-feet[1]));
        for(let i=0;i<hallFills.length;i++){hallFills[i].position.fromArray(nearest[i].position);hallFills[i].position.y-=.065;}
        hallX=feet[0];hallZ=feet[1];invalidated=true;
      }
      if(hallFills.length&&Math.abs(hallMix-wanted)>.015){
        hallMix+=(wanted-hallMix)*Math.min(1,dt*6);
        for(const local of hallFills)local.intensity=2.8*hallMix;
        invalidated=true;
      }
      if(windowLight){
        const room=area?.room??"";
        const spec=windowLights?.[room], electrical=nightFixtures.get(room);
        const windowMode=Boolean(spec)&&!night;
        // Fixed fixture selection by camera distance, with a stable tie-break; no placeholder lights for unknown endpoints.
        const fixture=windowMode?undefined:electrical?.reduce((a,b)=>{
          const da=(a.position[0]-feet[0])**2+(a.position[2]-feet[1])**2;
          const db=(b.position[0]-feet[0])**2+(b.position[2]-feet[1])**2;
          return db+.02<da?b:a;
        });
        const key=room+":"+(windowMode?"day":(fixture?.id??"bounce"))+":"+String(night);
        if(key!==currentWindowRoom){
          currentWindowRoom=key;windowEnergy=0;
          if(windowMode&&spec){
            windowLight.color.set("#e9efff");
            windowLight.position.fromArray(spec.origin);windowLight.target.position.fromArray(spec.target);
            const spread=spec.widthM??1.6;
            windowLight.angle=clamp(1.01+spread*.095,1.04,1.19);windowLight.penumbra=.94;
            windowLight.distance=clamp(windowLight.position.distanceTo(windowLight.target.position)+3.6,5.2,9);
            windowEnergy=clamp(10+spread*6.9,14,25);
          }else if(fixture){
            const p=fixture.position;windowLight.color.set(night?"#ffdfa9":"#fff0d7");
            // Source coordinates are authentic; emitter setback and illustrative intensity are rendering choices, not lux.
            windowLight.position.set(p[0],p[1]-.24,p[2]);windowLight.target.position.set(p[0],.35,p[2]);
            windowLight.angle=1.18;windowLight.penumbra=.86;windowLight.distance=6.6;
            windowEnergy=night?16.5:11.5;
          }
          windowLight.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true;
          canvas.dataset.karaRoomOptics=windowMode?"window":fixture?"fixture":"ambient";
          invalidated=true;
        }
        const amount=windowEnergy;
        if(Math.abs(windowMix-amount)>.015){
          windowMix+=(amount-windowMix)*Math.min(1,dt*(reduceMotion?100:7));
          windowLight.intensity=windowMix;invalidated=true;
        }
      }
    }
    if (dusk !== Number(night)) {
      dusk = clamp(dusk + dt * (night ? 2.3 : -2.3),0,1);
      ambient.intensity = dayFill * (1 - dusk * .78);
      sun.intensity = daySun * (1 - dusk * .91);
      scene.environmentIntensity = (hasBake ? .34 : (altMode ? .92 : .53)) * (1 - dusk * .62);
      if (horizon) scene.backgroundIntensity = 1.07 * (1 - dusk * .91);
      else (scene.background as InstanceType<typeof Color>).copy(skyDay).lerp(skyNight,dusk);
      for (const m of baked) m.lightMapIntensity = Number(m.userData.karaDayLightmap) * (1 - dusk * .78);
      invalidated = true;
    }
    if (ring.visible) { const pulsate = 1 + .19 * Math.sin(now / 155); ring.scale.setScalar(pulsate); invalidated = true; }
    if (holding && selected && now >= nextPreview) {
      nextPreview = now + 85;
      const item = catalogue.get(selected);
      ray.setFromCamera(center,eye);
      floorPlane.constant = -groundY;
      if (item && placementPoint()) {
        const outline = floorOutline(item,{id:selected,x:scratch.x,z:scratch.z,rotation});
        footprintPreview.geometry.dispose();
        footprintPreview.geometry = new BufferGeometry().setFromPoints(outline.map(([x,z])=>new Vector3(x,groundY+.025,z)));
        const valid=canPlaceItem(item,outline);
        footprintPreview.material.color.set(valid?"#ddff70":"#ff7959");
        // Render the actual selected prop at its legal position, but never autosave a preview.
        if(valid) transform(item,{id:selected,x:scratch.x,z:scratch.z,rotation});
        footprintPreview.visible = true;
        invalidated = true;
      } else { footprintPreview.visible = false; invalidated = true; }
    } else if (!holding && footprintPreview.visible) { footprintPreview.visible = false; invalidated = true; }
    const realtime = moving || controls.captured();
    if (!realtime && measuring) {
      // Flush the settled pose even if the last moving frame fell inside the HUD throttle.
      events.frame(snapshot()); nextReport=0;
      measuring = false; sampleStart = 0; framesDrawn = 0; smoothed = 0;
      events.measured(null);
    }
    if (realtime && !measuring) { measuring = true; sampleStart = now; framesDrawn = 0; }
    const activeRender = invalidated || realtime || now < forceUntil;
    if (activeRender) {
      view();
      if (now >= nextReport) {
        events.frame(snapshot());
        nextReport = now + 105;
      }
      if (measuring && now - sampleStart >= 370 && framesDrawn >= (smoothed ? 5 : 11)) {
        const exact = framesDrawn * 1000 / (now - sampleStart);
        smoothed = smoothed ? smoothed * .45 + exact * .55 : exact;
        events.measured(Math.max(1,Math.round(smoothed)));
        framesDrawn = 0; sampleStart = now;
      }
    } else { sampleStart = 0; framesDrawn = 0; }
    prefetchNear(now);
    if (mode === "santiye" && controls.captured() && now - lastPick >= 210) {
      lastPick = now;
      const value = describe();
      const k = value?.id || value?.label || "";
      if (k !== previousPick) { previousPick = k; events.inspection(value); }
    }
  }

  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    events.failure("WebGL bağlantısı kesildi. Sahneyi yeniden açabilirsin.");
  }, opts);
  motion.addEventListener("change", (e) => { reduceMotion = e.matches; }, opts);
  if (mode === "normal") for (const item of parked.values()) if (catalogue.has(item.id)) saveEdit(item,false);

  if (!go(initial)) throw Error("Oda yürüyüş alanına bağlanamadı.");
  resize.observe(canvas);
  reflow();
  forceUntil = performance.now() + 850;
  view();
  events.frame(snapshot());
  events.progress(100);
  frame = requestAnimationFrame(tick);
  return {
    go, snapshot, restoreCamera, showBoiler,
    ensureSector,
    setLayoutVariant,
    setFurnishingVisible(show:boolean) {
      if(mode!=="normal"||editOn)return false;
      clearBoiler(true);
      renderer.shadowMap.needsUpdate=true;furnishingShown=show;for(const node of furnishingRoots)node.visible=show;
      canvas.dataset.karaFurnishing=String(show);invalidated=true;forceUntil=performance.now()+400;return true;
    },
    capture: controls.enter,
    release: controls.release,
    showStructuralWitness(room:Room){
      const w=manifest.structuralWitnesses?.[room.id];
      if(!w||!canStand([w.position[0],w.position[2]]))return false;
      const soffit = mode==="normal"?w.finishSoffitM:w.rawSoffitM;
      const target:Point3=[w.target[0],soffit-.001,w.target[2]];
      return go({...room,viewCamera:{position:w.position,target,fov:w.fov}},false);
    },
    inspectStructure: () => mode==="santiye" || mode==="normal" && manifest.structuralWitnesses ? pickStructure() : null,
    pause(next: boolean) {
      paused = next; controls.pause(paused);
      if (next) events.frame(snapshot());
    },
    toggleNight() { night = !night; invalidated = true; return night; },
    setEditing(next: boolean) { clearBoiler(true);clickTarget=undefined;pendingWheel=0;controls.reset();cancelHeld();editOn = next && mode === "normal";notifySelection(); },
    editAction,
    editableItems(unit=sectorOf(feet)) { return [...catalogue.values()].filter(o=>o.unit===unit).map((o) => ({id:o.obstacle.id,label:o.label})).sort((a,b)=>a.label.localeCompare(b.label,"tr")); },
    takeItem(id: string) {
      if(!editOn||!catalogue.has(id)||catalogue.get(id)?.unit!==sectorOf(feet))return false;
      cancelHeld();selected=id;rotation=layout.get(id)?.rotation??0;holding=true;startReach();
      notifySelection("Kılavuzu uygun zemine getir ve E ile bırak.");return true;
    },
    rotateItem() { rotateHeld(-1); },
    undo,redo,resetItem,resetLayout,
    exportLayout() { return { project:manifest.projectId,revision:manifest.revision,items:[...parked.values(),...layout.values()] }; },
    focusDevice(device: ElectricalDevice, authored?: {camera:Point3;target:Point3;kind:"device"|"room-only"}) {
      if (!device.render3D || authored?.kind === "room-only" || (device.phases && !device.phases.includes(phase))) {
        ring.visible = false; invalidated = true; return false;
      }
      if (authored && canStand([authored.camera[0],authored.camera[2]]) && authored.camera[1] >= .95 && authored.camera[1] <= 2.2) {
        feet = [authored.camera[0],authored.camera[2]];
        groundY = authored.camera[1] - EYE;
        eye.position.set(...authored.camera);
      }
      lookAt(authored?.target ?? device.position);
      ring.position.fromArray(device.position);
      ring.visible = true;
      return true;
    },
    async setPhase(next: Phase) {
      const sequence = ++phaseGeneration;
      if (mode !== "elektrik") return false;
      if (!phaseScenes.has(next)) {
        if (next === "rough") return false;
        const spec = manifest.phaseLayers?.[next];
        if (!spec) return false;
        let pending = pendingLayers.get(next);
        if (!pending) {
          pending = (async () => {
            const bytes = await readBytes(spec,signal);
            const item = (await loader.parseAsync(bytes,"")).scene;
            try { signal.throwIfAborted(); inspectLayer(item); }
            catch (e) { disposeTree(item); throw e; }
            item.visible = false; scene.add(item); phaseScenes.set(next,item);
            return item;
          })();
          pendingLayers.set(next,pending);
          void pending.catch(() => pendingLayers.delete(next));
        }
        await Promise.all(next==="finish"?[pending,ensureFinishedBackdrop()]:[pending]);
      }else if(next==="finish")await ensureFinishedBackdrop();
      if (signal.aborted || sequence !== phaseGeneration) return false;
      if(rawBackdrop)rawBackdrop.visible=next!=="finish";
      if(finishedBackdrop)finishedBackdrop.visible=next==="finish";
      canvas.dataset.karaElectricBackdrop=next==="finish"?"finished":"raw";
      // Match fitted-switch finish with the same baked plaster/ceramic scene, not an unfinished brick backplate.
      if(next==="finish"&&!environmentTarget){
        const studio=new RoomEnvironment(),p=new PMREMGenerator(renderer);
        try{environmentTarget=p.fromScene(studio,.035,.1,100);}finally{studio.dispose();p.dispose();}
      }
      if(environmentTarget)scene.environment=next==="finish"?environmentTarget.texture:null;
      scene.environmentIntensity=next==="finish"?.52:.24;
      ambient.intensity=(next==="finish"?.79:dayFill)*(1-dusk*.78);
      sun.intensity=(next==="finish"?.47:daySun)*(1-dusk*.91);
      renderer.toneMappingExposure=next==="finish"?1.08:1.17;
      for (const [ph,node] of phaseScenes) node.visible = next === ph;
      phase = next;
      ring.visible = false;
      invalidated = true; forceUntil = performance.now() + 550;
      return true;
    },
    setSpeed(next: number) { speed = clamp(next, .65, 1.65); },
    setQuality(next: Quality) { if (quality === next) return; quality = next; scale = 1; reflow(); },
    setMasonry(show: boolean) {
      let hidden = 0;
      scene.traverse((node) => {
        if (node.userData.karaPhase === "construction" && node.userData.karaLayer === "masonry") {
          node.visible = show;
          if (!show) hidden++;
        }
      });
      canvas.dataset.karaMasonry = String(show);
      canvas.dataset.karaMasonryHidden = String(hidden);
      invalidated = true;
    },
    qaView(from: [number, number, number], target: [number, number, number], fov: number) {
      if (process.env.NODE_ENV !== "development") return;
      controls.reset();
      transition = undefined;
      feet = [from[0], from[2]];
      groundY = from[1] - EYE;
      qaFov = fov;
      aim.fromArray(target).sub(eye.position.set(...from));
      yaw = targetYaw = Math.atan2(-aim.x, -aim.z);
      pitch = targetPitch = Math.atan2(aim.y, Math.hypot(aim.x, aim.z));
      reflow();
      view();
    },
    inspect(position: [number, number, number]) {
      aim.fromArray(position).sub(eye.position);
      targetYaw = Math.atan2(-aim.x, -aim.z);
      targetPitch = clamp(Math.atan2(aim.y, Math.hypot(aim.x, aim.z)), -1.25, 1.25);
      invalidated = true;
    },
  };
}
export type Walking = Awaited<ReturnType<typeof createWalk>>;
