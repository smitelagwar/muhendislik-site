'use client';
import {useState} from 'react';
import s from './wall-reading.module.css';

const walls = {
  'DH-1': {title:'Tuğla duvar', body:'Yatay delikli tuğla', cm:19},
  'DH-2': {title:'Betonarme duvar', body:'Betonarme', cm:25},
} as const;
type WallId = keyof typeof walls;

export default function WallReading(){
 const [id,setId]=useState<WallId>('DH-1');
 const wall=walls[id];
 const layers=[{key:'plaster',label:'İç alçı sıva',cm:2},{key:id==='DH-1'?'brick':'concrete',label:wall.body,cm:wall.cm},{key:'insulation',label:'XPS yalıtım',cm:13},{key:'mortar',label:'Dış harç',cm:3}];
 return <details className={s.detail}>
  <summary>Duvarın yalıtım kesiti</summary>
  <div className={s.body}>
   <p className={s.proposal}><strong>Görselleştirilen öneri</strong> EPS üzerinde dış sıva ve boyalı son kat. Aşağıdaki kesit EPS önerisinin değil, mevcut raporun kesitidir.</p>
   <div className={s.caption}>Kaynak · ısı yalıtım raporu</div>
   <div className={s.options} role="group" aria-label="Dış duvar tipi">
    {(Object.keys(walls) as WallId[]).map(key=><button type="button" key={key} aria-pressed={id===key} onClick={()=>setId(key)}>{key} · {walls[key].title}</button>)}
   </div>
   <div className={s.directions} aria-hidden="true"><span>İÇ</span><span>DIŞ</span></div>
   <div className={s.strip} style={{gridTemplateColumns:layers.map(x=>x.cm+'fr').join(' ')}} aria-hidden="true">
    {layers.map((l,i)=><span key={l.key} data-layer={l.key}>{i+1}</span>)}
   </div>
   <ol className={s.layers} aria-live="polite">{layers.map((l,i)=><li key={l.key}><span aria-hidden="true">{i+1}.</span> {l.label}<b>{l.cm} cm</b></li>)}</ol>
   <p className={s.note}>Raporda (s. 3) her iki dış duvarda 13 cm XPS tanımlıdır. Mimari kesitteki nominal 20 cm tuğla, raporda 19 cm’dir. Bu değerler EPS için hesap veya uygulama onayı değildir.</p>
  </div>
 </details>
}