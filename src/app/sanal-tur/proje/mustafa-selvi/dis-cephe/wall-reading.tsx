'use client';
import { useState } from 'react';
import s from './wall-reading.module.css';

const walls = {
  'DH-1': { title: 'Tuğla duvar', body: 'Yatay delikli tuğla', cm: 19 },
  'DH-2': { title: 'Betonarme duvar', body: 'Betonarme', cm: 25 },
} as const;
type WallId = keyof typeof walls;

// The report and its architectural section have different nominal masonry dimensions.
// This diagram intentionally represents the report only. It is not a cut through the mesh.
export default function WallReading() {
  const [id, setId] = useState<WallId>('DH-1');
  const wall = walls[id];
  const layers = [
    { key: 'plaster', label: 'İç alçı sıva', cm: 2 },
    { key: id === 'DH-1' ? 'brick' : 'concrete', label: wall.body, cm: wall.cm },
    { key: 'insulation', label: 'XPS yalıtım', cm: 13 },
    { key: 'mortar', label: 'Dış harç', cm: 3 },
  ];
  return <details className={s.detail}>
    <summary>Duvarın yalıtım kesiti</summary>
    <div className={s.body}>
      <div className={s.options} role="group" aria-label="Dış duvar tipi">
        {(Object.keys(walls) as WallId[]).map(key => <button type="button" key={key} aria-pressed={id === key} onClick={() => setId(key)}>{key} · {walls[key].title}</button>)}
      </div>
      <div className={s.directions} aria-hidden="true"><span>İÇ</span><span>DIŞ</span></div>
      <div className={s.strip} style={{gridTemplateColumns:layers.map(x=>x.cm+'fr').join(' ')}} aria-hidden="true">
        {layers.map((l,i)=><span key={l.key} data-layer={l.key}>{i+1}</span>)}
      </div>
      <ol className={s.layers} aria-live="polite">
        {layers.map((l,i)=><li key={l.key}><span aria-hidden="true">{i+1}.</span> {l.label}<b>{l.cm} cm</b></li>)}
      </ol>
      <p className={s.note}>Kalınlıklar projeye ait ısı yalıtım raporundan (s. 3). Mimari kesitte tuğla nominal 20 cm, raporda 19 cm. Pembe son kat görsel tercihtir. Bu şema balkon altı ya da bütün cepheler için uygulama detayı değildir.</p>
    </div>
  </details>;
}
