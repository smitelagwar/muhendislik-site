"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Box, ChevronLeft, ChevronRight, HardHat, Images, Layers3, Map, RotateCcw, X } from "lucide-react";
import { assetUrl, routeFor, unitName, type Manifest } from "@/lib/sanal-tur/ihsan-erbulut/manifest";
import { decodePose, encodePose } from "@/lib/sanal-tur/ihsan-erbulut/view-link";
import type { Layer, Selected, StructurePlan, View } from "@/lib/sanal-tur/ihsan-erbulut/structure-plan";
import styles from "../../suheyla-kara/tasiyici/structure.module.css";

const options: {id:Layer;name:string;mark:string}[]=[
  {id:"beam",name:"Kirişler",mark:"#bd6a37"},{id:"column",name:"Kolonlar",mark:"#487a73"},
  {id:"shear-wall",name:"Perdeler",mark:"#2d6a8a"},{id:"masonry",name:"Dolgu duvarlar",mark:"#88938d"},
  {id:"slab",name:"Döşemeler",mark:"#909ba2"},{id:"stair",name:"Merdiven",mark:"#a77d5a"},
];
const defaultIds: Layer[]=["beam","column","shear-wall","masonry","stair"];
const metre=new Intl.NumberFormat("tr-TR",{maximumFractionDigits:2,minimumFractionDigits:2});

export function PlanView({manifest}:{manifest:Manifest}){
  const canvas=useRef<HTMLCanvasElement>(null),ctx=useRef<StructurePlan|null>(null),photos=useRef<HTMLDialogElement>(null);
  const [state,status]=useState<"loading"|"ready"|"error">("loading"),[attempt,retry]=useState(0);
  const [units]=useState(()=>[...new Set(manifest.rooms.map(r=>r.unit))].sort((a,b)=>a.localeCompare(b,"tr",{numeric:true})));
  const [picked,setPicked]=useState<Selected|null>(null),[index,setIndex]=useState(0);
  const shots=manifest.structuralShots??[],activeShot=shots[index];
  const [ids,setIds]=useState<string[]>([]), [returnTour,setReturnTour]=useState(routeFor("santiye"));
  useEffect(()=>{
    const here=new URL(window.location.href), rid=here.searchParams.get("oda");
    if(!manifest.rooms.some(r=>r.id===rid))return;
    // validate finite ranges against the target project at the tour entry, not against unrelated rooms.
    const h=encodePose(decodePose(here.hash));
    setReturnTour(routeFor("santiye",rid!)+h);
  },[manifest]);
  const [view,setView]=useState<View>("iso"),[unit,setUnit]=useState(""),[layers,setLayers]=useState(()=>new Set(defaultIds));
  useEffect(()=>{
    if(!canvas.current)return;
    const abort=new AbortController(),c=canvas.current;
    c.addEventListener("webglcontextlost",e=>{e.preventDefault();status("error");abort.abort();},{signal:abort.signal});
    void import("@/lib/sanal-tur/ihsan-erbulut/structure-plan").then(async({createStructurePlan})=>{
      if(abort.signal.aborted)return;
      ctx.current=await createStructurePlan(c,manifest,abort.signal,setPicked);
      if(!abort.signal.aborted){setIds(ctx.current.ids());status("ready");}
    }).catch(()=>{if(!abort.signal.aborted)status("error");});
    return ()=>{abort.abort();ctx.current=null;};
  },[manifest,attempt]);
  useEffect(()=>{if(state==="ready"){ctx.current?.layers(layers);}},[layers,state]);
  useEffect(()=>{if(state==="ready"){ctx.current?.unit(unit);ctx.current?.view(view);}},[unit,view,state]);
  const enabled=state==="ready";
  const [photoOpen,setPhotoOpen]=useState(false);
  return <main className={styles.shell} data-kara-structural={state}>
    <header className={styles.header}>
      <Link href={returnTour} className={styles.arrow} title="Şantiye turuna dön" aria-label="Şantiye turuna dön"><ArrowLeft size={19}/></Link>
      <div><small>İHSAN ERBULUT · 2. NORMAL KAT</small><h1>Kiriş, kolon ve perde yerleşimi</h1></div>
      <div className={styles.controls}>
        {shots.length>0&&<button type="button" onClick={()=>{setPhotoOpen(true);photos.current?.showModal();}}><Images size={16}/> Yakın bakışlar</button>}
        <select aria-label="Taşıyıcı eleman kodu" title="Paftadaki eleman koduna git" disabled={!enabled} value={picked?.id??""} onChange={e=>ctx.current?.byId(e.target.value)}>
          <option value="">Eleman koduna git…</option>{ids.filter(id=>layers.has(ctx.current?.idLayer(id) as Layer)).map(id=><option key={id} value={id}>{id}</option>)}
        </select>
        <select aria-label="Görünüm alanı" disabled={!enabled} value={unit} onChange={e=>setUnit(e.target.value)}>
          <option value="">Tüm kat</option>{units.map(u=><option key={u} value={u}>{unitName(u)}</option>)}
        </select>
        <button type="button" aria-pressed={view==="iso"} disabled={!enabled} onClick={()=>setView("iso")}><Box size={16}/> 3B görünüm</button>
        <button type="button" aria-pressed={view==="top"} disabled={!enabled} onClick={()=>setView("top")}><Map size={16}/> Üstten</button>
        <button type="button" aria-label="Görünümü sıfırla" disabled={!enabled} onClick={()=>{setUnit("");setView("iso");setPicked(null);setLayers(new Set(defaultIds));ctx.current?.reset();}}><RotateCcw size={16}/></button>
      </div>
    </header>
    <section className={styles.stage}>
      <canvas key={attempt} ref={canvas} aria-label="İhsan Erbulut normal kat taşıyıcı modeli"/>
      <fieldset className={styles.filters} disabled={!enabled}>
        <legend><Layers3 size={13}/> Katmanlar</legend>
        {options.map(x=><label key={x.id}><input type="checkbox" checked={layers.has(x.id)} onChange={e=>{const checked=e.currentTarget.checked;setLayers(old=>{const copy=new Set(old);if(checked)copy.add(x.id);else copy.delete(x.id);return copy;});}}/>
          <span style={{background:x.mark}}/>{x.name}
        </label>)}
      </fieldset>
      {state==="loading"&&<p className={styles.state} role="status">Doğrulanmış taşıyıcı geometri yükleniyor…</p>}
      {state==="error"&&<div className={styles.state} role="alert"><p>Taşıyıcı model açılamadı.</p><button onClick={()=>{status("loading");retry(i=>i+1);}}>Yeniden dene</button></div>}
      {picked&&enabled&&<div className={styles.detail} role="status" data-kara-structural-picked={picked.id??picked.type}>
        <strong>{picked.id && picked.title!==picked.id ? picked.id+" · " : ""}{picked.title}</strong>
        {picked.widthM&&picked.depthM&&<span>Paftadaki kesit: {Math.round(picked.widthM*100)} × {Math.round(picked.depthM*100)} cm</span>}
        {picked.type==="beam"&&<span>Kat zemininden ham alt yüz: {metre.format(picked.minY)} m</span>}
        <span>Model koordinatı: X {metre.format(picked.x)} m · Z {metre.format(picked.z)} m</span>
      </div>}
    </section>
    {shots.length>0&&<dialog className={styles.photos} ref={photos} aria-label="Taşıyıcı yakın bakışları" onClose={()=>setPhotoOpen(false)} onKeyDown={e=>{
      if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();setIndex(i=>(i+(e.key==="ArrowLeft"?-1:1)+shots.length)%shots.length);}
    }}>
      <div><strong>Taşıyıcı yakın bakışları</strong><button type="button" aria-label="Yakın bakışları kapat" onClick={()=>photos.current?.close()}><X size={18}/></button></div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {photoOpen&&activeShot&&<img src={assetUrl(activeShot.image)} alt={activeShot.label}/>}
      <div><button type="button" aria-label="Önceki yakın bakış" onClick={()=>setIndex(i=>(i-1+shots.length)%shots.length)}><ChevronLeft size={17}/></button>
        <span>{activeShot?.label} · {index+1}/{shots.length}</span>
        <button type="button" aria-label="Sonraki yakın bakış" onClick={()=>setIndex(i=>(i+1)%shots.length)}><ChevronRight size={17}/></button></div>
    </dialog>}
    <footer className={styles.footer}><span><HardHat size={15}/> Şantiye turuyla aynı taşıyıcı model. Konumlar modelin yerel eksenlerindedir.</span><span>Elemana tıkla · Sürükleyerek döndür · Tekerlekle yaklaş</span></footer>
  </main>;
}
