"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, Box, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Crosshair, Download, Eye, EyeOff,
  Gauge, HardHat, Images, Layers3, LoaderCircle, Map as MapIcon, Maximize, Moon, Pencil, Redo2, RotateCcw, Sun, Undo2, X, Zap,
} from "lucide-react";
import {
  MODES, assetUrl, inPolygon, routeFor, titleByMode, unitName,
  type ElectricalDevice, type Manifest, type Mode, type Phase, type Room,
} from "@/lib/sanal-tur/suheyla-kara/manifest";
import { readBytes, verifyDetails, type ElectricalDetails } from "@/lib/sanal-tur/suheyla-kara/details";
import type { EditSelection } from "@/lib/sanal-tur/suheyla-kara/edit";
import type { KaraAction } from "@/lib/sanal-tur/suheyla-kara/input";
import type { SceneInspection, Walking } from "@/lib/sanal-tur/suheyla-kara/walk";
import { KaraMap, type MapMarker } from "./plan";
import { ElectricalPanel, PhaseBar } from "./electrical";
import styles from "./kara.module.css";

type Status = { type:"loading"; percent:number } | { type:"ready" } | { type:"error"; message:string };
type Panel = "map" | "settings" | "electric" | "help" | "gallery" | null;
type Quality = "otomatik" | "akici" | "detayli";
const icons = { normal:Box, santiye:HardHat, elektrik:Zap };
const modeLabel = { normal:"İç mekân turu", santiye:"Şantiye turu", elektrik:"Elektrik turu" };
const panelTitle = { map:"Kat planı", settings:"Tur ayarları", electric:"Hatları incele", help:"Tur kontrolleri", gallery:"Render galerisi" };

export function Tour({ mode, manifest, initial }: { mode:Mode; manifest:Manifest; initial:Room }) {
  const canvas=useRef<HTMLCanvasElement>(null), stick=useRef<HTMLDivElement>(null);
  const stage=useRef<HTMLElement>(null), close=useRef<HTMLButtonElement>(null);
  const trigger=useRef<HTMLElement|null>(null), walk=useRef<Walking|null>(null), chosen=useRef(initial);
  const actionRef=useRef<(a:KaraAction)=>void>(()=>{}), chooseSeq=useRef(0);
  const [status,setStatus]=useState<Status>({type:"loading",percent:0});
  const [retry,setRetry]=useState(0), [room,setRoom]=useState(initial);
  const [marker,setMarker]=useState<MapMarker|null>(null), [panel,setPanel]=useState<Panel>(null);
  const [locked,setLocked]=useState(false), [fps,setFps]=useState<number|null>(null);
  const [night,setNight]=useState(false), [speed,setSpeed]=useState(1), [quality,setQuality]=useState<Quality>("otomatik");
  const [unit,setUnit]=useState(initial.unit), [phase,setPhase]=useState<Phase>("rough"), [phasePending,setPhasePending]=useState<Phase|null>(null);
  const [details,setDetails]=useState<ElectricalDetails|null>(null), [detailError,setDetailError]=useState(false), [detailRetry,setDetailRetry]=useState(0);
  const [masonry,setMasonry]=useState(true), [hit,setHit]=useState<SceneInspection|null>(null), [editing,setEditing]=useState(false);
  const [edit,setEdit]=useState<EditSelection|null>(null), [notice,setNotice]=useState("");
  const [items,setItems]=useState<{id:string;label:string}[]>([]);
  const [gallery,setGallery]=useState(0), [alternateLayout,setAlternateLayout]=useState(false),[furnishing,setFurnishing]=useState(true);

  useEffect(()=>{
    const abort=new AbortController();
    let last=-1;
    const failure=(message:string)=>{
      if(abort.signal.aborted)return;
      setStatus({type:"error",message}); abort.abort();
    };
    void import("@/lib/sanal-tur/suheyla-kara/walk").then(async({createWalk})=>{
      if(abort.signal.aborted)return;
      const engine=await createWalk(canvas.current!,stick.current!,manifest,mode,chosen.current,abort.signal,{
        progress(p){if(!abort.signal.aborted&&last!==p){last=p;setStatus({type:"loading",percent:p});}},
        frame:setMarker,
        failure,
        locked:setLocked,
        lockUnavailable:()=>setNotice("İmleç kilidi açılamadı. Sürükleyerek keşfedebilirsin."),
        measured:setFps,
        inspection:setHit,
        selection(item,reason){setEdit(item);if(reason)setNotice(reason);},
        action(a){actionRef.current(a);},
        hint:setNotice,
      });
      if(abort.signal.aborted)return;
      walk.current=engine;
      if(process.env.NODE_ENV==="development"){
        const w=window as Window & { __karaQaView?: Walking["qaView"] };
        w.__karaQaView=engine.qaView;
        abort.signal.addEventListener("abort",()=>{delete w.__karaQaView;},{once:true});
      }
      setStatus({type:"ready"});
    }).catch((e:unknown)=>{
      if(process.env.NODE_ENV==="development") console.error(e);
      failure(e instanceof Error&&!/webgl|renderer/i.test(e.message)?"Bu turun sahne verileri yüklenemedi.":"Bu tarayıcıda 3B sahne başlatılamadı.");
    });
    return ()=>{abort.abort();walk.current=null;};
  },[manifest,mode,retry]);

  useEffect(()=>{
    if(status.type!=="ready")return;
    walk.current?.pause(panel!==null);
    walk.current?.setSpeed(speed);
    walk.current?.setQuality(quality);
    walk.current?.setMasonry(masonry);
  },[panel,speed,quality,masonry,status]);

  const galleryLength=manifest.shots?.length??1;
  useEffect(()=>{
    if(panel)close.current?.focus();
    const escape=(e:KeyboardEvent)=>{
      if(!panel||e.repeat)return;
      const textInput=e.target instanceof HTMLElement&&e.target.closest("input,select,textarea,[contenteditable='true']");
      if(panel==="gallery"&&!textInput&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&(e.key==="ArrowLeft"||e.key==="ArrowRight")){
        e.preventDefault();setGallery(g=>(g+galleryLength+(e.key==="ArrowRight"?1:-1))%galleryLength);return;
      }
      if(e.key==="Escape"||(panel==="map"&&e.code==="KeyM"&&!textInput&&!e.ctrlKey&&!e.altKey&&!e.metaKey)){
        e.preventDefault();setPanel(null);(trigger.current??canvas.current)?.focus({preventScroll:true});
      }
    };
    window.addEventListener("keydown",escape);
    return ()=>window.removeEventListener("keydown",escape);
  },[panel,galleryLength]);

  useEffect(()=>{
    if(!notice)return;
    const t=setTimeout(()=>setNotice(""),4300);
    return ()=>clearTimeout(t);
  },[notice]);

  useEffect(()=>{
    if(panel!=="electric"||details||!manifest.electricalDetails)return;
    const abort=new AbortController();
    void readBytes(manifest.electricalDetails,abort.signal).then((bytes)=>{
      const value=verifyDetails(JSON.parse(new TextDecoder().decode(bytes)),manifest.electrical.devices);
      if(!abort.signal.aborted){setDetails(value);setDetailError(false);}
    }).catch(()=>{if(!abort.signal.aborted)setDetailError(true);});
    return ()=>abort.abort();
  },[details,detailRetry,manifest.electrical.devices,manifest.electricalDetails,panel]);

  const activeRoom=useMemo(()=>{
    if(!marker)return room;
    const p:[number,number]=[marker.x,marker.z];
    return manifest.rooms.find((r)=>r.roomOutline?.some((a)=>inPolygon(p,a.outer)&&!a.holes.some((h)=>inPolygon(p,h))))??room;
  },[marker,room,manifest.rooms]);
  const units=[...new Set(manifest.rooms.map((r)=>r.unit))].sort((a,b)=>a==="ortak"?-1:b==="ortak"?1:a.localeCompare(b,"tr",{numeric:true}));
  const shots=manifest.shots??[{id:"cover",label:"Proje renderı",image:manifest.cover}];
  const shownShot=shots[gallery%shots.length];
  const proposal=mode==="normal"?manifest.furnitureVariant:undefined;
  const access=(r:Room)=>r.access;
  const activeIndex=manifest.rooms.findIndex((r)=>r.id===activeRoom.id);
  const facing=marker?((Math.round(-marker.yaw*180/Math.PI)%360+360)%360)+"°":"";
  async function choose(r:Room,animate=true){
    const engine=walk.current, seq=++chooseSeq.current;
    if(!engine)return false;
    if(mode==="normal"&&manifest.furnitureSectors?.[r.unit]&&r.unit!==activeRoom.unit){
      setNotice(unitName(r.unit)+" sahnesi hazırlanıyor…");
    }
    try{await engine.ensureSector(r.unit);}
    catch{if(chooseSeq.current===seq)setNotice("Bu dairenin 3B paketi yüklenemedi.");return false;}
    if(chooseSeq.current!==seq||!engine.go(r,animate))return false;
    chosen.current=r;setRoom(r);setUnit(r.unit);setPanel(null);
    if(!alternateLayout&&proposal?.roomId===r.id)setNotice(proposal.defaultLabel);
    if(editing)setItems(engine.editableItems());
    window.history.replaceState(null,"",routeFor(mode,r.id));
    canvas.current?.focus({preventScroll:true});
    return true;
  }
  function step(offset:number){
    choose(manifest.rooms[(activeIndex+offset+manifest.rooms.length)%manifest.rooms.length]);
  }
  function open(p:Panel, from?:HTMLElement){
    trigger.current=from??canvas.current;
    if(p==="map")setUnit(activeRoom.unit);
    if(p==="electric"&&!details&&!manifest.electricalDetails)setDetailError(true);
    walk.current?.pause(true); // Publish the final walk position in the same render as the panel.
    walk.current?.release();
    setPanel(p);
  }
  function dismiss(){setPanel(null);trigger.current?.focus({preventScroll:true});}
  function editMode(){
    if(mode!=="normal"||!walk.current)return;
    if(alternateLayout){setNotice("Kişisel düzenleme için önce pafta yerleşimine dön.");return;}
    if(!furnishing){setNotice("Düzenlemek için önce tefrişi göster.");return;}
    if(!manifest.doorFences?.length){
      setNotice("Taşınabilir eşya paketi bu sürümde yok.");return;
    }
    const next=!editing;setEditing(next);walk.current.setEditing(next);
    if(next)setItems(walk.current.editableItems());
    if(next){canvas.current?.focus({preventScroll:true});setNotice("Nişangâhla eşyayı seç; E al/bırak, Q/R döndür, X iptal, Ctrl+Z geri al.");}
  }
  useEffect(()=>{
    actionRef.current=(a)=>{
      if(a==="map")open("map");
      if(a==="editor")editMode();
      if(a==="electric"&&mode==="elektrik")open("electric");
      if(a==="help")open("help");
      if(a==="reset")choose(initial,false);
      if(a==="inspect"&&mode==="elektrik")open("electric");
    };
  });
  async function choosePhase(p:Phase){
    if(p===phase||!walk.current)return;
    setPhasePending(p);
    try{
      if(await walk.current.setPhase(p))setPhase(p);
      else if(!manifest.phaseLayers)setNotice("Bu evrenin doğrulanmış 3B paketi yok.");
    }catch{setNotice("Bu evre yüklenemedi. Önceki evre açık kaldı.");}
    finally{setPhasePending((pending)=>pending===p?null:pending);}
  }
  async function focusPoint(device:ElectricalDevice){
    const info=details?.devices[device.id]?.focus;
    const target=manifest.rooms.find((r)=>r.id===(device.roomId??info?.roomId));
    if(target)await choose(target,false);
    const marked=walk.current?.focusDevice(device,info);
    if(marked||target)setPanel(null);
    if(!marked)setNotice("Bu elemanın 3B konumu doğrulanmış değil; pafta kaydı korunur.");
  }
  function showSoffit(){
    if(!walk.current?.showStructuralWitness(activeRoom)){setNotice("Bu bakış noktası kişisel düzende kapalı.");return;}
    canvas.current?.focus({preventScroll:true});
    setNotice("Oda içindeki doğrulanmış taşıyıcı bakışı. İncelemek için nişangâhı yüzeye getirip E’ye bas.");
  }
  function swapLayout(){
    if(!proposal||editing||!walk.current)return;
    if(walk.current.setLayoutVariant(!alternateLayout)){setAlternateLayout(!alternateLayout);setNotice(alternateLayout?"Pafta yerleşimi geri getirildi.":proposal.alternateLabel);}
  }
  function showFurniture(){
    if(!walk.current?.setFurnishingVisible(!furnishing))return;
    setFurnishing(!furnishing);setNotice(furnishing?"Tefriş yalnız görünümde gizlendi; pafta ve çarpışma sınırları aynı.":"Pafta tefrişi yeniden gösteriliyor.");
  }
  function changeLight(){
    setNight(walk.current?.toggleNight()??false);
  }
  function fullScreen(){
    if(document.fullscreenElement){document.exitFullscreen().catch(()=>{});return;}
    if(stage.current?.requestFullscreen)void stage.current.requestFullscreen().catch(()=>setNotice("Tam ekran açılamadı."));
  }
  function exportLocal(){
    const content=walk.current?.exportLayout();if(!content)return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(content,null,2)],{type:"application/json"}));
    const l=document.createElement("a");l.href=url;l.download="suheyla-kara-yerlesim.json";l.click();
    setTimeout(()=>URL.revokeObjectURL(url),700);
  }
  const ready=status.type==="ready";

  return <main ref={stage} className={styles.stage} data-kara-state={status.type} data-kara-mode={mode} data-kara-revision={manifest.revision}
    data-kara-lock={String(locked)} data-kara-edit={String(editing)} data-kara-layout={alternateLayout?"gezilebilir-oneri":"pafta"}>
    <canvas key={retry} ref={canvas} className={styles.canvas} tabIndex={0}
      data-kara-x={marker?.x.toFixed(4)} data-kara-z={marker?.z.toFixed(4)} data-kara-yaw={marker?.yaw.toFixed(4)} data-kara-pitch={marker?.pitch.toFixed(4)}
      aria-label={modeLabel[mode]+". F ile imleci kilitle, W A S D ile yürü, yön tuşlarıyla dön, M ile kat planını aç."}/>
    <div className={styles.edgeShade} aria-hidden="true"/>
    <header className={styles.fpsHeader}>
      <Link href={routeFor()} prefetch={false} className={styles.circle} aria-label="Projenin girişine dön"><ArrowLeft size={20}/></Link>
      <div className={styles.identity}><small>Süheyla Kara · 2. Kat</small><h1>{modeLabel[mode]}</h1></div>
      <nav className={styles.switch} aria-label="Tur modu">
        {MODES.map((m)=>{const Icon=icons[m];return <Link key={m} href={routeFor(m,activeRoom.id)} prefetch={false}
          aria-current={m===mode?"page":undefined}><Icon size={15}/><span>{titleByMode[m]}</span></Link>;})}
      </nav>
      <div className={styles.actions}>
        {mode==="normal"&&<>
          <button className={styles.circle} type="button" aria-label={furnishing?"Tefrişi gizle":"Tefrişi göster"} aria-pressed={!furnishing} title={furnishing?"Tefrişi gizle (sadece görünüm)":"Tefrişi göster"} disabled={!ready||editing} onClick={showFurniture}>{furnishing?<EyeOff size={17}/>:<Eye size={17}/>}</button>
          <button className={styles.circle} type="button" aria-label={night?"Gündüz":"Akşam"} onClick={changeLight} disabled={!ready}>{night?<Sun size={18}/>:<Moon size={17}/>}</button>
          <button className={styles.circle} type="button" aria-label="Render galerisi" onClick={(e)=>open("gallery",e.currentTarget)}><Images size={17}/></button>
        </>}
        <button className={styles.circle} type="button" aria-label="Tur kontrolleri" onClick={(e)=>open("help",e.currentTarget)}><CircleHelp size={18}/></button>
        <button className={[styles.circle,styles.wideOnly].join(" ")} type="button" aria-label="Tam ekran" onClick={fullScreen}><Maximize size={16}/></button>
      </div>
    </header>

    {!ready&&<section className={styles.loading} aria-live="polite" role={status.type==="error"?"alert":"status"}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.loadImage} src={assetUrl(manifest.cover)} alt=""/>
      <div className={styles.loadCard}>
        <p className={styles.overline}>Süheyla Kara · 2. Kat</p>
        {status.type==="loading"?<>
          <p className={styles.loadTitle}><LoaderCircle className={styles.spinner} size={20}/> {modeLabel[mode]} hazırlanıyor</p>
          <progress value={status.percent} max={100} aria-label="Sahne yükleme durumu"/>
        </>:<>
          <p className={styles.loadTitle}>{status.message}</p>
          <button type="button" className={styles.pill} onClick={()=>{setFps(null);setStatus({type:"loading",percent:0});setRetry((r)=>r+1);}}>
            <RotateCcw size={16}/> Yeniden dene
          </button>
          <button type="button" className={styles.pill} onClick={()=>window.location.reload()}>
            Sayfayı yenile
          </button>
        </>}
      </div>
    </section>}
    <div ref={stick} className={styles.floatingStick} data-kara-stick aria-hidden="true" hidden={!ready||panel!==null}><span/></div>

    {ready&&<>
      <div className={styles.performance}><span data-kara-fps={fps??undefined}><b>{fps??"–"}</b> FPS</span>
        <button type="button" aria-label="Tur ayarları" title="Tur ayarları" onClick={(e)=>open("settings",e.currentTarget)}><Gauge size={16}/></button>
      </div>
      {!panel&&<span className={styles.reticle} aria-hidden="true"/>}
      {mode==="elektrik"&&<section className={styles.electricTools} aria-label="Elektrik turu araçları">
        <button type="button" className={styles.pill} onClick={(e)=>open("electric",e.currentTarget)}><Zap size={16}/> Hatları incele <kbd>L</kbd></button>
        <PhaseBar phase={phase} loading={phasePending} details={details} choose={(p)=>void choosePhase(p)}/>
      </section>}
      {mode==="normal"&&!editing&&(manifest.structuralWitnesses?.[activeRoom.id]||proposal&&activeRoom.unit==="d7")&&<div className={styles.siteTool} aria-label="Oda turu araçları">
        {manifest.structuralWitnesses?.[activeRoom.id]&&<>
          <button type="button" className={styles.pill} title="Bu odadaki doğrulanmış taşıyıcı bakış noktasına geç" onClick={showSoffit}><Box size={16}/> Tavana bak</button>
          <button type="button" className={styles.pill} onClick={()=>{if(!walk.current?.inspectStructure())setNotice("Kiriş veya perde yüzüne bak, E ile pafta türünü aç.");}}><Crosshair size={16}/> İncele <kbd>E</kbd></button>
        </>}
        {proposal&&activeRoom.unit==="d7"&&<button type="button" className={styles.pill} aria-pressed={alternateLayout} title={proposal.alternateLabel} onClick={swapLayout}><Layers3 size={16}/> {alternateLayout?"Pafta düzenine dön":"Berjer yerleşimi (öneri)"}</button>}
      </div>}
      {mode==="santiye"&&<div className={styles.siteTool}>
        <Link className={styles.pill} href="/sanal-tur/proje/suheyla-kara/tasiyici"><Layers3 size={16}/> Taşıyıcı planı</Link>
        {manifest.structuralWitnesses?.[activeRoom.id]&&<button type="button" className={styles.pill} onClick={showSoffit}><Box size={16}/> Tavana bak</button>}
        <button type="button" className={styles.pill} aria-pressed={!masonry} onClick={()=>setMasonry((x)=>!x)}><HardHat size={16}/> Yalnız taşıyıcılar</button>
        <button type="button" className={styles.pill} onClick={()=>{if(!walk.current?.inspectStructure())setNotice("Nişangâhı yakındaki kiriş, kolon, perde veya duvara getir.");}}><Crosshair size={15}/> İncele <kbd>E</kbd></button>
      </div>}
      {hit&&!panel&&(mode==="santiye"||mode==="normal"&&!editing)&&<aside className={styles.inspectTag} role="status" data-structure-id={hit.id||undefined} data-structure-layer={hit.layer}><Crosshair size={15}/>
        <div><strong>{hit.label}{hit.id&&!hit.label.includes(hit.id)?" · "+hit.id:""}</strong>
        <small data-kara-inspected-surface={hit.surface}>{hit.material}{hit.section?" · Pafta kesiti: "+hit.section:""}{hit.rawSoffit!==undefined?" · Kat zemininden ham kiriş altı "+hit.rawSoffit.toLocaleString("tr-TR",{minimumFractionDigits:2,maximumFractionDigits:2})+" m":""}</small></div>
      </aside>}
      {access(activeRoom)==="viewpoint-only"&&<p className={styles.viewOnlyNotice} role="status">Burası sabit bir balkon bakışı. Paftada yürüyerek geçilebilen bir kapı doğrulanmadı.</p>}
      <div className={styles.roomHud} data-kara-room={activeRoom.id}>
        <button type="button" className={styles.hudPlan} aria-label="Kat planını aç" title="Kat planı (M)" aria-keyshortcuts="M" onClick={(e)=>open("map",e.currentTarget)}>
          <KaraMap manifest={manifest} marker={marker} room={activeRoom} mini/>
        </button>
        <div className={styles.hudRoom}>
          <small title="Kat planına göre yön">{unitName(activeRoom.unit)}{facing&&" · "+facing}</small>
          <label><strong>{activeRoom.label}</strong><ChevronDown size={13}/>
            <select value={activeRoom.id} aria-label="Oda" onChange={(e)=>{
              const r=manifest.rooms.find((a)=>a.id===e.target.value);if(r)choose(r);
            }}>
              {units.map((u)=><optgroup key={u} label={unitName(u)}>{manifest.rooms.filter((r)=>r.unit===u).map((r)=>
                <option key={r.id} value={r.id}>{r.label}{access(r)==="viewpoint-only"?" · Bakış noktası":""}</option>)}</optgroup>)}
            </select>
          </label>
        </div>
        <div className={styles.roomArrows}><button type="button" onClick={()=>step(-1)} aria-label="Önceki oda"><ChevronLeft size={16}/></button>
          <button type="button" onClick={()=>step(1)} aria-label="Sonraki oda"><ChevronRight size={16}/></button></div>
      </div>
      <div className={styles.walkHud}>
        <button type="button" className={[styles.pill,styles.desktopOnly].join(" ")} aria-label="FPS yürüyüşü" aria-pressed={locked}
          onClick={()=>locked?walk.current?.release():walk.current?.capture()}>
          <Crosshair size={17}/>{locked?"İmleci bırak":"FPS yürüyüşü"}<kbd>{locked?"Esc":"F"}</kbd>
        </button>
        <button type="button" className={styles.circle} title="Başlangıç konumu" aria-label="Başlangıç konumu" onClick={()=>choose(initial,false)}><RotateCcw size={16}/></button>
        {mode==="normal"&&<button type="button" className={styles.pill} aria-pressed={editing} onClick={editMode}><Pencil size={15}/> <span>Düzenle</span><kbd>B</kbd></button>}
      </div>
      {!panel&&notice&&<p className={styles.notice} role="status">{notice}</p>}
      {editing&&!panel&&<div className={styles.editor}>
        <div><small>Bu tarayıcıdaki düzen</small><strong>{edit?.label??"Taşınabilir bir eşyaya bak"}</strong>
          {items.length>0&&<select className={styles.itemSelect} aria-label="Eşya seç" value={edit?.id??""} onChange={(e)=>{
            if(e.target.value){walk.current?.takeItem(e.target.value);canvas.current?.focus({preventScroll:true});}
          }}>
            <option value="">Listeden eşya seç</option>
            {items.map((item)=><option key={item.id} value={item.id}>{item.label}</option>)}
          </select>}</div>
        <button className={styles.pill} type="button" onClick={()=>walk.current?.editAction()} aria-label={edit?.grabbing?"Eşyayı bırak":"Eşyayı al"}>
          <Crosshair size={16}/>{edit?.grabbing?"Bırak":"Al"}<kbd>E</kbd>
        </button>
        <button type="button" className={styles.circle} onClick={()=>walk.current?.rotateItem()} aria-label="Eşyayı döndür" disabled={!edit?.grabbing}><RotateCcw size={16}/></button>
        <button type="button" className={styles.circle} onClick={()=>walk.current?.undo()} aria-label="Son hareketi geri al"><Undo2 size={16}/></button>
        <button type="button" className={styles.circle} onClick={()=>walk.current?.redo()} aria-label="Son hareketi yinele" title="Yinele (Ctrl+Y)"><Redo2 size={16}/></button>
        <button type="button" className={styles.circle} onClick={()=>walk.current?.resetItem()} aria-label="Eşyayı pafta konumuna döndür" title="Pafta konumuna dön" disabled={!edit}><RotateCcw size={16}/></button>
        <button type="button" className={styles.circle} onClick={()=>walk.current?.resetLayout()} aria-label="Tüm kişisel düzeni sıfırla" title="Tüm kişisel düzeni sıfırla"><Layers3 size={16}/></button>
        <button type="button" className={styles.circle} onClick={exportLocal} aria-label="Düzeni indir"><Download size={16}/></button>
      </div>}
    </>}

    {panel&&<div className={styles.dialogBackdrop} onClick={(e)=>{if(e.target===e.currentTarget)dismiss();}}>
      <section role="dialog" aria-modal="true" aria-label={panelTitle[panel]} className={[styles.dialog,panel==="electric"?styles.modalWide:""].join(" ")}>
        <header className={styles.dialogHead}><div><small>Süheyla Kara · 2. Kat</small><h2>{panelTitle[panel]}</h2></div>
          <button type="button" className={styles.circle} ref={close} onClick={dismiss} aria-label="Paneli kapat"><X size={19}/></button></header>
        {panel==="map"&&<>
          <KaraMap manifest={manifest} room={activeRoom} marker={marker}/>
          <label className={styles.field}><span>Daire / ortak alan</span><select value={unit} onChange={(e)=>setUnit(e.target.value)}>
            {units.map((u)=><option key={u} value={u}>{unitName(u)}</option>)}</select></label>
          <div className={styles.roomGrid}>{manifest.rooms.filter((r)=>r.unit===unit).map((r)=><button type="button"
            key={r.id} onClick={()=>choose(r)} aria-pressed={r.id===activeRoom.id}>{r.label}
            {access(r)==="viewpoint-only"&&<small>Bakış noktası</small>}</button>)}</div>
          {unit==="d7"&&<p className={styles.helpNote}><strong>D7 mutfak:</strong> Evye ve bulaşık makinesi mimari tefrişe göre gösterildi. Sıhhi tesisat paftasında evye yaklaşık 27 cm, bulaşık makinesi 21 cm farklı işaretli; uygulama yeri teyit gerektirir.</p>}
          <p className={styles.helpNote}>D7 balkonuna pafta düzeninde de salondan yürüyerek çıkabilirsin. Kapısı doğrulanmayan diğer dört balkon ayrı bakış noktasıdır.</p>
        </>}
        {panel==="settings"&&<>
          <label className={styles.field}><span>Görüntü kalitesi</span><select value={quality} onChange={(e)=>setQuality(e.target.value as Quality)}>
            <option value="otomatik">Otomatik</option><option value="akici">Akıcı</option><option value="detayli">Detaylı</option>
          </select></label>
          <label htmlFor="kara-pace" className={styles.field}><span>Yürüme hızı <output aria-hidden="true">{speed.toLocaleString("tr-TR")}×</output></span>
            <input id="kara-pace" type="range" min=".65" max="1.65" step=".05" value={speed} onChange={(e)=>setSpeed(Number(e.target.value))}/></label>
          <p className={styles.helpNote}>FPS, sahne çizimlerinin geçen süreye oranıdır. Kamera duruyorsa son etkin ölçüm kalır.</p>
        </>}
        {panel==="help"&&<dl className={styles.helpTable}>
          <dt>Gezin</dt><dd>W/S veya ↑/↓ ileri ve geri; A/D yana adım, ←/→ dönüş. Shift hızlandırır. Tekerlekle adım at veya Shift basılıyken sahneye tıkla. Eşyaların içinden geçebilirsin; duvarlar ve taşıyıcılar geçişi durdurur.</dd>
          <dt>Dokunmatik</dt><dd>Sol yarıda bastığın yerde çubuk açılır; bırakınca durursun. Aynı anda sağ parmakla bakışı çevir.</dd>
          <dt>Kat planı</dt><dd>M ile aç; M veya Esc ile tura dön.</dd>
          <dt>FPS bakışı</dt><dd>F veya sahneye tıkla. Esc ile imleci bırak. İmleç kilidi desteklenmiyorsa sürükleyerek bak.</dd>
          {mode==="santiye"&&<><dt>Yapıyı incele</dt><dd>Nişangâhı taşıyıcıya getir. E ile kimliği ve paftada doğrulanan kesiti gör.</dd></>}
          {mode==="elektrik"&&<><dt>Hatları incele</dt><dd>L ile daire, pano, linye ve sorti seç. Şematik iz ile 3B eğitim görünümü birbirinden ayrıdır.</dd></>}
          {mode==="normal"&&<><dt>Kişisel düzen</dt><dd>B ile düzenlemeyi aç. E ile al/bırak, tekerlekle tutuş mesafesini ayarla, Q/R ile 90° döndür; X taşımayı iptal eder. Ctrl+Z geri alır, Ctrl+Y yineler. Yerleşim bu tarayıcıda saklanır.</dd></>}
        </dl>}
        {panel==="gallery"&&<div className={styles.gallery}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={assetUrl(shownShot.image)} alt={shownShot.label}/>
          <div><button type="button" className={styles.circle} aria-label="Önceki render" onClick={()=>setGallery((g)=>(g-1+shots.length)%shots.length)}><ChevronLeft size={18}/></button>
            <span>{shownShot.label} · {1+(gallery%shots.length)}/{shots.length}</span>
            <button type="button" className={styles.circle} aria-label="Sonraki render" onClick={()=>setGallery((g)=>(g+1)%shots.length)}><ChevronRight size={18}/></button></div>
          {shownShot.roomId&&<button className={styles.pill} type="button" onClick={()=>{const to=manifest.rooms.find(r=>r.id===shownShot.roomId);if(to)choose(to);}}>Mekâna git</button>}
        </div>}
        {panel==="electric"&&<ElectricalPanel manifest={manifest} room={activeRoom} marker={marker} details={details} phase={phase}
          loadingPhase={phasePending} setPhase={(p)=>void choosePhase(p)} focus={focusPoint} loadError={detailError} retry={()=>{setDetailError(false);setDetailRetry((x)=>x+1);}}/>}
      </section>
    </div>}
  </main>;
}
