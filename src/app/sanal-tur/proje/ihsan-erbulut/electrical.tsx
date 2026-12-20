"use client";

import { useMemo, useState } from "react";
import { CrosshairIcon, CircleHelpIcon, PlayIcon, ZapIcon } from "lucide-react";
import { DEFAULT_PHASES, type ElectricalDetails } from "@/lib/sanal-tur/ihsan-erbulut/details";
import { unitName, type Category, type ElectricalDevice, type Manifest, type Phase, type Room } from "@/lib/sanal-tur/ihsan-erbulut/manifest";
import { KaraMap, circuitColors, type MapMarker } from "./plan";
import styles from "../suheyla-kara/kara.module.css";

const categories = { kuvvetli:"Kuvvetli akım", zayif:"Zayıf akım", aydinlatma:"Aydınlatma" };
const sources = { paftadan:"Paftada gösterilen", temsili:"Temsili", "teyit-bekliyor":"Teyit gerekiyor" };

export function PhaseBar({phase, loading, details, choose}: {
  phase:Phase; loading:Phase|null; details:ElectricalDetails|null; choose:(p:Phase)=>void;
}) {
  const phases = details?.phases ?? DEFAULT_PHASES;
  return <div className={styles.phaseTool}>
    <div role="group" aria-label="Tesisat görünüm evresi" className={styles.phaseBar}>
      {phases.map((p,i)=><button type="button" key={p.id} aria-pressed={phase===p.id} className={styles.phase}
        onClick={()=>choose(p.id)} disabled={loading===p.id}>
        <small>0{i+1}</small>{loading===p.id?"Yükleniyor":p.label}
      </button>)}
    </div>
    <p>{phases.find((p)=>p.id===phase)?.note}</p>
  </div>;
}

export function ElectricalPanel({manifest, room, marker, details, phase, loadingPhase, setPhase, focus, loadError, retry}: {
  manifest:Manifest; room:Room; marker:MapMarker|null; details:ElectricalDetails|null;
  phase:Phase; loadingPhase:Phase|null; setPhase:(p:Phase)=>void;
  focus:(device:ElectricalDevice)=>void; loadError:boolean; retry:()=>void;
}) {
  const units=useMemo(()=>[...new Set(manifest.rooms.map((r)=>r.unit))].sort((a,b)=>a.localeCompare(b,"tr",{numeric:true})),[manifest.rooms]);
  const [unit,setUnit]=useState(room.unit);
  const [category,setCategory]=useState<Category>("kuvvetli");
  const [selectedCircuit,setSelectedCircuit]=useState("");
  const [selectedDevice,setSelectedDevice]=useState<string>();
  const [replay,setReplay]=useState(0);
  const [playing,setPlaying]=useState(false);
  const circuits=details?.circuits.filter((c)=>(unit==="tum-kat"||c.unitId===unit)&&c.category===category)??[];
  const active=circuits.find((c)=>c.id===selectedCircuit);
  const filtered=manifest.electrical.devices.filter((d)=>d.category===category&&(unit==="tum-kat"||manifest.rooms.find((r)=>r.id===d.roomId)?.unit===unit));
  const byId=new Map(manifest.electrical.devices.map((d)=>[d.id,d]));
  const fromCircuit=active?.endpointIds.map((a)=>byId.get(a)).filter((d):d is ElectricalDevice=>!!d);
  const endpoints=active ? (fromCircuit ?? []) : filtered;
  const chosen=selectedDevice?byId.get(selectedDevice):endpoints[0];
  const evidence=chosen?details?.devices[chosen.id]:null;
  const supported=!!evidence?.focus&&!!chosen?.render3D&&(!chosen?.phases||chosen.phases.includes(phase))&&evidence?.focus?.kind!=="room-only";
  const shown=chosen&&!endpoints.some((a)=>a.id===chosen.id)?[...endpoints,chosen]:endpoints;
  const tracks=active?.tracks??[];
  const source=active?.source??"Kayıtlar paftadaki konuma göre listelenir; aynı grupta görünmeleri aynı linyeye bağlı oldukları anlamına gelmez.";
  const panel=active?.panelId?byId.get(active.panelId):undefined;
  const panelFocus=panel?details?.devices[panel.id]?.focus:undefined;
  const showPanelInRoom=!!panel?.render3D&&panelFocus?.kind==="device";
  function showPanel(){
    if(!panel)return;
    setSelectedDevice(panel.id);
    if(showPanelInRoom)focus(panel);
  }
  return <div className={styles.electricalInspector}>
    <PhaseBar phase={phase} loading={loadingPhase} details={details} choose={setPhase}/>
    {loadError&&<p className={styles.message} role="alert">Devre kanıtı yüklenemedi. <button onClick={retry} type="button">Yeniden dene</button></p>}
    {!details&&!loadError&&<p className={styles.message} role="status">Pafta devreleri hazırlanıyor…</p>}
    <div className={styles.electricalGrid}>
      <div className={styles.electricSide}>
        <label className={styles.field}><span>Daire / tablo</span>
          <select value={unit} onChange={(e)=>{setUnit(e.target.value);setSelectedCircuit("");setSelectedDevice(undefined);setReplay(0);setPlaying(false);}}>
            <option value="tum-kat">Tüm kat</option>
            {units.map((u)=><option key={u} value={u}>{unitName(u)}</option>)}
          </select>
        </label>
        <label className={styles.field}><span>Hat grubu</span>
          <select value={category} onChange={(e)=>{setCategory(e.target.value as Category);setSelectedCircuit("");setSelectedDevice(undefined);setReplay(0);setPlaying(false);}}>
            {Object.entries(categories).map(([c,name])=><option key={c} value={c}>{name}</option>)}
          </select>
        </label>
        <div role="group" aria-label="Devre seçimi" className={styles.circuitList}>
          <button type="button" aria-pressed={!active} onClick={()=>{setSelectedCircuit("");setSelectedDevice(undefined);setReplay(0);setPlaying(false);}}>
            <span>Bu gruptaki tüm pafta elemanları</span><small>{filtered.length} kayıt · devreden bağımsız</small>
          </button>
          {circuits.map((c)=><button key={c.id} type="button" onClick={()=>{setSelectedCircuit(c.id);setSelectedDevice(undefined);setReplay(0);setPlaying(false);}} aria-pressed={c.id===active?.id}>
            <span>{c.label}</span><small>{unit==="tum-kat"&&c.unitId?unitName(c.unitId)+" · ":""}{c.ref}</small>
          </button>)}
        </div>
        {details&&circuits.length===0&&<p className={styles.helpNote}>Bu filtrede ayrı bir linye kaydı yok. Pafta elemanları aşağıda listelenir.</p>}
        {active&&endpoints.length===0&&<p className={styles.helpNote} role="status">Bu linye için paftada doğrulanabilir son uç yok{!tracks.length?"; güzergâh gösterilmiyor.":"; gösterilen iz kısmi."}</p>}
        <label className={styles.field}><span>{active ? "Bu linyenin sortileri" : "Genel pafta elemanları"}</span>
          <select value={chosen?.id??""} onChange={(e)=>setSelectedDevice(e.target.value||undefined)}>
            {!endpoints.length&&<option value="">Kayıt yok</option>}
            {chosen&&!endpoints.some((x)=>x.id===chosen.id)&&<option value={chosen.id}>{chosen.label} · {chosen.id.toUpperCase()}</option>}
            {endpoints.map((d)=><option key={d.id} value={d.id}>{d.label} · {d.id.toUpperCase()}</option>)}
          </select>
        </label>
      </div>
      <div className={styles.electricMain}>
        <KaraMap manifest={manifest} room={room} marker={marker} devices={shown} tracks={tracks} replay={playing?replay:0}
          category={category} selected={chosen?.id}/>
        <div className={styles.trackBar}>
          <span><i style={{background:circuitColors[category]}}/> {active?.ref ?? categories[category]}</span>
          <div className={styles.actions}>
            <button type="button" className={styles.pill} onClick={()=>{setReplay((x)=>x+1);setPlaying(true);}} disabled={tracks.length===0}><PlayIcon size={16}/> {playing?"İzi tekrar oynat":"İzi oynat"}</button>
            {playing&&<button type="button" className={styles.pill} onClick={()=>setPlaying(false)}>İzi durdur</button>}
          </div>
        </div>
        <p className={styles.helpNote}><CircleHelpIcon size={15}/> Bu bir pafta izidir. Gerçek boru, güzergâh ve montaj ölçüsü değildir.</p>
        {panel&&<button type="button" className={styles.pill} onClick={showPanel}><CrosshairIcon size={15}/> {showPanelInRoom?"Panoya git":"Panoyu planda göster"}</button>}
        <p className={styles.helpNote}>{source} {tracks.some((t)=>t.status==="kısmi")&&"Bazı izler kısmi; pano sürekliliği taahhüt edilmez."}</p>
        {chosen&&<div className={styles.evidence}>
          <strong><ZapIcon size={16}/> {chosen.label}</strong>
          {panel?.id===chosen.id&&<small>Bu işaret daire panosudur; linye son ucu değildir.</small>}
          <p>{evidence?.status??sources[chosen.sourceStatus]} {evidence?.mountNote??chosen.heightNote}</p>
          {chosen.notes?.filter(n=>n!==evidence?.status&&n!==evidence?.mountNote).map((n,i)=><p key={i}>{n}</p>)}
          {!supported&&<p>{chosen.render3D?"Seçili evrede bu elemanın 3B işareti yok.":"Bu eleman yalnızca planda gösteriliyor."}</p>}
          <button type="button" className={styles.pill} onClick={()=>focus(chosen)}><CrosshairIcon size={15}/> {supported?"3B konuma bak":"İlgili mekâna git"}</button>
        </div>}
      </div>
    </div>
  </div>;
}
