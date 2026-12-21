import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import {dressLeafMaterial,lensHit} from './leaf-lens.mjs';
import {siteTag,indexCars} from './yard-clearance.mjs';
import {indexCanopies} from './canopy-clearance.mjs';
import {firstVisibleModelHit} from './picking.mjs';
import {boundedTarget,outsideEye,treeSafeFlight,treeSafeEye} from './camera.mjs';
const root = '/selvi-cephe/';
export function mount(box, h, initialId, saved) {
    const scene = new T.Scene();
    scene.background = new T.Color(0xc7d4de);
    scene.fog = new T.FogExp2(0xc6cdc9, .0016);
    const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false });
    const cn = renderer.domElement;
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    cn.setAttribute('aria-label', 'Etkileşimli üç boyutlu dış cephe; ok tuşları ile döndürün, artı ve eksi ile yaklaşın ve uzaklaşın.');
    cn.tabIndex = -1;
    box.appendChild(cn);
    const camera = new T.PerspectiveCamera(39, 1, .12, 1200), controls = new OrbitControls(camera, cn);
    controls.enabled = false;
    controls.enableDamping = true;
    controls.dampingFactor = .13;
    controls.rotateSpeed = .55;
    controls.zoomSpeed = .85;
    controls.screenSpacePanning = true;
    controls.minDistance = 1.65;
    controls.maxDistance = 245;
    controls.maxPolarAngle = Math.PI * .94;
    controls.minPolarAngle = .10;
    const hemi = new T.HemisphereLight(0xf0f6ff, 0xbfb7ac, .66);
    scene.add(hemi);
    const sun = new T.DirectionalLight(0xfff1dc, 2.05);
    sun.castShadow = true;
    sun.shadow.bias = -.00019;
    sun.shadow.normalBias = .018;
    sun.shadow.mapSize.setScalar(box.clientWidth > 700 ? 2048 : 1024);
    scene.add(sun, sun.target);
    const floor = new T.Mesh(new T.PlaneGeometry(1300, 1300), new T.MeshStandardMaterial({ color: 0x8e8a82, roughness: .96 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    let model = null, data = null, env = null, live = true, lost = false, raf = 0, rendered = 0, start = performance.now(), dirty = true, interact = false, lastId = '', frameBudget = 30, size = 40, late = !!saved?.late;
    let inDraw = false;
    let fly = null, canopyIndex = null, carIndex = null, rainIndex=null, altIndex=null;
    const abort = new AbortController();
    const v = (p) => new T.Vector3(...p);
    const invalidate = () => { dirty = true; frameBudget = 36; if (!raf && !inDraw && live && !lost && !document.hidden)
        raf = requestAnimationFrame(draw); };
    function draw(now) {
        raf = 0;
        if (!live || lost || document.hidden)
            return;
        inDraw = true;
        const changed = controls.update();
        if (fly) {
            const f = Math.min(1, (now - fly.t) / 560), s = f * f * (3 - 2 * f);
            controls.target.lerpVectors(fly.c, fly.d, s);
            camera.position.fromArray(treeSafeEye(fly.route, s, data.grade));
            camera.lookAt(controls.target);
            dirty = true;
            if (f === 1) {
                fly = null;
                controls.update();
            }
        }
        if (data) {
            const center = controls.target, b = boundedTarget(center.toArray(),data.grade);
            const dx=b[0]-center.x, dy=b[1]-center.y, dz=b[2]-center.z;
            if(dx||dy||dz){center.fromArray(b);camera.position.x+=dx;camera.position.y+=dy;camera.position.z+=dz;dirty=true;}
            const a=outsideEye(camera.position.toArray(),data.grade);
            if(Math.abs(a[0]-camera.position.x)+Math.abs(a[1]-camera.position.y)+Math.abs(a[2]-camera.position.z)>1e-6){camera.position.fromArray(a);camera.lookAt(center);dirty=true;}
        }
        if (canopyIndex && (dirty || changed || interact || fly)) {
            // Circumsphere of the actual near rectangle, plus a small margin.
            const h = Math.tan(T.MathUtils.degToRad(camera.fov/2));
            const radius = Math.max(.24,camera.near*Math.sqrt(1+h*h*(1+camera.aspect**2))+.04);
            if(siteShown&&carIndex?.correct(camera.position,radius)){camera.lookAt(controls.target);dirty=true;}
            if(siteShown&&canopyIndex.correct(camera.position,controls.target,radius)){camera.lookAt(controls.target);dirty=true;}
            // A pipe belongs to the building even with the parcel context hidden.
            // The six schematic ground runs are protected only when actually shown.
            if(rainIndex?.correct(camera.position,controls.target,radius)||(axesShown&&altIndex?.correct(camera.position,controls.target,radius))){camera.lookAt(controls.target);dirty=true;}
        }
        if (dirty || changed || interact || fly) {
            renderer.render(scene, camera);
            rendered++;
            dirty = false;
        }
        if (now - start >= 600) {
            h.fps(Math.min(300, Math.round(rendered * 1000 / (now - start))));
            start = now;
            rendered = 0;
        }
        inDraw = false;
        if (fly || interact || changed || --frameBudget > 0) {
            raf = requestAnimationFrame(draw);
        }
        else {
            h.fps(0);
        }
    }
    const manual = () => { fly = null; if (lastId) {
        lastId = '';
        h.pose('');
    } invalidate(); };
    const startMotion = () => { interact = true; invalidate(); };
    const changedByInput = () => { if(interact && !inDraw) manual(); else invalidate(); };
    const endMotion = () => { interact = false; invalidate(); };
    controls.addEventListener('start', startMotion);
    controls.addEventListener('change', changedByInput);
    controls.addEventListener('end', endMotion);
    function resize() { const W = Math.max(1, box.clientWidth), H = Math.max(1, box.clientHeight); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, W < 680 ? 1.6 : 1.75)); renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); if (data && lastId)
        go(lastId, true); invalidate(); }
    const obs = new ResizeObserver(resize);
    obs.observe(box);
    resize();
    // Only warm already-modelled practicals and recessed interior finishes at sunset.
    // Never tint the exterior finish or make every window glow.
    const practicalLights = new Map();
    const siteObjects = [], axesObjects=[], rainObjects=[];let axesShown=saved?.axes===true;
    function setAxes(show){axesShown=show;axesObjects.forEach(m=>{m.visible=show});renderer.shadowMap.needsUpdate=true;invalidate();}
    let siteShown = saved?.site !== false;
    function setSite(shown) {
        siteShown=shown;
        siteObjects.forEach(o=>{o.visible=shown});
        renderer.shadowMap.needsUpdate=true;
        invalidate();
    }
    function registerPractical(m) {
        if (practicalLights.has(m) || !m.emissive || !m.emissive.getHex()) return;
        let boost = 1;
        if (/Isik lensi/i.test(m.name)) boost = 2.4;
        else if (/Oda-gun|Oda-tavan|Vitrin-duvar/.test(m.name)) boost = 2.05;
        else if (/Icmekan-kum|Perde-keten/.test(m.name)) boost = 1.6;
        if (boost !== 1) practicalLights.set(m,{base:m.emissiveIntensity,boost});
    }
    function setLight(isLate) { late = isLate; const center = new T.Vector3(23.65,8.5,-11.65); sun.target.position.copy(center); sun.position.copy(center).add(new T.Vector3(isLate ? -1.25 : -.62, isLate ? .50 : 1.12, isLate ? -.45 : -.76).multiplyScalar(size)); sun.color.setHex(isLate ? 0xffd8ae : 0xfff1dc); sun.intensity = isLate ? 1.85 : 2.25; hemi.intensity = isLate ? .55 : .58; for (const [mat,k] of practicalLights) mat.emissiveIntensity = k.base * (isLate ? k.boost : 1); scene.environmentIntensity = isLate ? .35 : .65; scene.backgroundIntensity = isLate ? .64 : .82; renderer.shadowMap.needsUpdate = true; invalidate(); }
    function clearInertia(){const d=controls.enableDamping;controls.enableDamping=false;controls.update();controls.enableDamping=d;}
    function animateEye(dest,eye,id){
        const p=camera.position.toArray(), q=outsideEye(eye.toArray(),data.grade);
        const retail=data.views.find(v=>v.id==='zemin')?.eye, nearRetail=retail&&Math.hypot(...p.map((v,i)=>v-retail[i]))<2.1;
        const guard=siteShown&&(id==='zemin'||lastId==='zemin'||nearRetail);
        fly={t:performance.now(),route:treeSafeFlight(p,q,guard),c:controls.target.clone(),d:dest.clone()};
    }
    function go(id, instant = false) {
        if (!data)
            return;
        const e = data.views.find(e => e.id === id) ?? data.views[0];
        if (!e)
            return;
        clearInertia();
        const dest = v(e.target), eye = v(e.eye);
        if(e.id==='cati' && camera.aspect>=.95) eye.sub(dest).multiplyScalar(1.25).add(dest);
        if (!e.fit && e.id !== 'zemin' && camera.aspect < .95) {
            eye.sub(dest).multiplyScalar(1.19).add(dest);
        }
        if (e.fit && camera.aspect < 1.55) {
            eye.sub(dest).multiplyScalar(Math.min(3.15, 1.55 / camera.aspect)).add(dest);
        }
        // Keep the street view at the drawn pedestrian eye height even when portrait framing needs more setback.
        if (e.id === 'sokaktan') eye.y = e.eye[1];
        const dist = eye.distanceTo(dest);
        controls.maxDistance = Math.max(190, size * 7, dist * 1.5);
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        fly = null;
        if (instant || reduced) {
            controls.target.copy(dest);
            camera.position.copy(eye);
            controls.update();
        }
        else {
            animateEye(dest,eye,e.id);
        }
        lastId = e.id;
        h.pose(e.id);
        invalidate();
    }
    function zoom(f) { manual(); const o = camera.position.clone().sub(controls.target), d = T.MathUtils.clamp(o.length() * f, controls.minDistance, controls.maxDistance); camera.position.copy(controls.target).add(o.setLength(d)); controls.update(); invalidate(); }
    function orbit(a, e) { manual(); const sph = new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target)); sph.theta += a; sph.phi = T.MathUtils.clamp(sph.phi + e, controls.minPolarAngle, controls.maxPolarAngle); camera.position.copy(controls.target).add(new T.Vector3().setFromSpherical(sph)); controls.update(); invalidate(); }
    const keys = (ev) => { if (!live || lost || !model) return; if (ev.key === 'Home')
        go(data?.views[0]?.id || '');
    else if (ev.key === 'ArrowLeft')
        orbit(-.105, 0);
    else if (ev.key === 'ArrowRight')
        orbit(.105, 0);
    else if (ev.key === 'ArrowUp')
        orbit(0, -.07);
    else if (ev.key === 'ArrowDown')
        orbit(0, .07);
    else if (['+', '='].includes(ev.key))
        zoom(.85);
    else if (ev.key === '-')
        zoom(1.18);
    else
        return; ev.preventDefault(); };
    const ray = new T.Raycaster();
    const select = (ev) => { if (!live || lost || !model)
        return; const r = cn.getBoundingClientRect(); ray.setFromCamera(new T.Vector2(2 * (ev.clientX - r.left) / r.width - 1, 1 - 2 * (ev.clientY - r.top) / r.height), camera); const px=Math.min(cn.width-1,Math.max(0,Math.floor((ev.clientX-r.left)*cn.width/r.width))), py=cn.height-1-Math.min(cn.height-1,Math.max(0,Math.floor((ev.clientY-r.top)*cn.height/r.height))); const hit = firstVisibleModelHit(ray, model, h=>lensHit(h,px,py)); if (!hit)
        return; manual(); const p = hit.point.clone(), off = camera.position.clone().sub(p).setLength(Math.min(Math.max(4, size * .16), camera.position.distanceTo(p))); const eye=p.clone().add(off); if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){controls.target.copy(p);camera.position.copy(eye);controls.update()}else {animateEye(p,eye)} invalidate(); };
    cn.addEventListener('keydown', keys);
    cn.addEventListener('dblclick', select);
    const visibility = () => { if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
        interact = false;
    }
    else {
        start = performance.now();
        rendered = 0;
        invalidate();
    } };
    document.addEventListener('visibilitychange', visibility);
    const contextLost = (e) => { e.preventDefault(); lost = true; interact=false; controls.enabled=false;cn.tabIndex=-1; cancelAnimationFrame(raf); raf = 0; h.fps(0); h.error('Grafik bağlantısı kesildi. Modeli yeniden açabilirsiniz.'); };
    cn.addEventListener('webglcontextlost', contextLost);
    const release = (node) => { node.traverse(o => { const mesh = o; if (mesh.isMesh) {
        mesh.geometry.dispose();
        for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
            for (const x of Object.values(m))
                if (x instanceof T.Texture)
                    x.dispose();
            m.dispose();
        }
    } }); };
    async function init() {
        try {
            const read = await fetch(root + 'manifest.json', { signal: abort.signal, cache: 'no-cache' });
            if (!read.ok)
                throw new Error('manifest');
            const m = await read.json();
            if (!live)
                return;
            if (!m.views?.length || !m.model || !m.sky)
                throw new Error('manifest');
            data = m;
            floor.position.y = -.055; // studio backdrop stays below the drawn road surface
            h.progress('Cephe modeli yükleniyor…');
            const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
            // Lighting reflections are an optional enhancement. A delayed sky must not block the model.
            new RGBELoader().loadAsync(root+m.sky).then(tex=>{
                if(!live||lost){tex.dispose();return;}
                env=tex;tex.mapping=T.EquirectangularReflectionMapping;scene.environment=tex;scene.background=tex;
                scene.backgroundBlurriness=.02; scene.backgroundRotation.y=-.55;scene.environmentRotation.y=-.55;invalidate();
            }).catch(()=>{});
            const gl = await loader.loadAsync(root + m.model, p => { if (live && p.total)
                h.progress('Cephe modeli · %' + Math.floor(p.loaded / p.total * 100)); });
            if (!live || lost) {
                release(gl.scene);
                return;
            }
            model = gl.scene;
            model.traverse(o => { const mesh = o; if (mesh.isMesh) {
                let axis=false,pipe=false;for(let q=mesh;q;q=q.parent){if(/^R5_YI_AKS_/.test(q.name))axis=true;if(/YI-(?:0[1-9]|1[0-2])(?:[^0-9]|$)/.test(q.name))pipe=true;}if(pipe&&!axis)rainObjects.push(mesh);if(axis){axesObjects.push(mesh);mesh.visible=axesShown;}
                if (siteTag(mesh)) {siteObjects.push(mesh);mesh.visible=siteShown;}
                const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
                mats.forEach(m=>{registerPractical(m);dressLeafMaterial(mesh,m);});
                mesh.castShadow = !mats.every(m => m.transparent && m.opacity < .45);
                mesh.receiveShadow = true;
            } });
            canopyIndex = indexCanopies(siteObjects,m=>/^SITE_R3__0[78]_/.test(siteTag(m))||/^SITE_R5__Bah/.test(siteTag(m)));
            carIndex=indexCars(siteObjects);rainIndex=indexCanopies(rainObjects,()=>true);altIndex=indexCanopies(axesObjects,()=>true);
            scene.add(model);
            // Shadow detail is anchored to the project, never to optional surrounding context.
            size = 49;
            Object.assign(sun.shadow.camera, { left: -size * .83, right: size * .83, top: size * .83, bottom: -size * .83, near: .2, far: size * 4.6 });
            sun.shadow.camera.updateProjectionMatrix();
            setLight(late);
            if(saved && !saved.id && saved.position && saved.target){
                go(initialId || m.views[0].id, true);
                controls.target.fromArray(saved.target);camera.position.fromArray(saved.position);controls.update();
                lastId='';h.pose('');
            }else go(saved?.id || initialId || m.views[0].id, true);
            controls.enabled=true;cn.tabIndex=0;
            h.loaded(m);
            invalidate();
        }
        catch (err) {
            if (live)
                console.error('Cephe yüklenemedi:', err instanceof Error ? err.name + ': ' + err.message : err);
            if (live)
                h.error('3B model bu bağlantıda açılamadı. Tekrar deneyebilir veya cephe görselini inceleyebilirsiniz.');
        }
    }
    init();
    return { go, zoom, light: setLight, site: setSite, axes:setAxes, orbit, snapshot:()=>model?({id:lastId, position:camera.position.toArray(),target:controls.target.toArray(),late,site:siteShown,axes:axesShown}):null,stop() { live = false; abort.abort(); cancelAnimationFrame(raf); obs.disconnect(); controls.dispose(); document.removeEventListener('visibilitychange', visibility); cn.removeEventListener('webglcontextlost', contextLost); cn.removeEventListener('dblclick', select); cn.removeEventListener('keydown', keys); release(scene); env?.dispose(); sun.shadow.map?.dispose(); renderer.dispose(); cn.remove(); } };
}
