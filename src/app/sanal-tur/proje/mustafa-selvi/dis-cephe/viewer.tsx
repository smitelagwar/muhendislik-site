"use client";
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import { ArrowLeft, RotateCcw, Sun, Sunset, MoveUpRight, Minus, Plus, Info, X, ChevronLeft, ChevronRight, Building2, Maximize, Minimize } from 'lucide-react';
import type { Facade, Stage } from './scene';
import s from './viewer.module.css';
export default function Viewer(){
 const box=useRef<HTMLDivElement>(null), frame=useRef<HTMLElement>(null), stage=useRef<Stage|null>(null), infoButton=useRef<HTMLButtonElement>(null), panel=useRef<HTMLDialogElement>(null);
 const [data,setData]=useState<Facade|null>(null),[pose,setPose]=useState(''),[status,setStatus]=useState('Cephe modeli hazırlanıyor…'),[error,setError]=useState(''),[attempt,setAttempt]=useState(0),[late,setLate]=useState(false),[info,setInfo]=useState(false),[fps,setFps]=useState(0),[expanded,setExpanded]=useState(false);
 useEffect(()=>{let dead=false; const initial=new URLSearchParams(location.search).get('bakis')||'';setData(null);setError('');setLate(false);setStatus('Cephe modeli hazırlanıyor…');
 import('./scene').then(({mount})=>{if(dead||!box.current)return;stage.current=mount(box.current,{loaded:m=>{if(!dead){setData(m);setStatus('')}},progress:t=>{if(!dead)setStatus(t)},pose:id=>{if(!dead){setPose(id);const u=new URL(location.href);if(id&&id!=='genel')u.searchParams.set('bakis',id);else u.searchParams.delete('bakis');window.history.replaceState(null,'',u)}},fps:n=>{if(!dead)setFps(n)},error:e=>{if(!dead){setError(e);setStatus('')}}},initial);}).catch(()=>{if(!dead){setError('Bu cihazda 3B görüntü açılamadı. Aşağıdan dış cephe görseline ulaşabilirsiniz.');setStatus('')}});
 return()=>{dead=true;stage.current?.stop();stage.current=null}},[attempt]);
 useEffect(()=>{const cb=()=>setExpanded(Boolean(document.fullscreenElement));document.addEventListener('fullscreenchange',cb);return()=>document.removeEventListener('fullscreenchange',cb)},[]);
 useEffect(()=>{if(info&&!panel.current?.open)panel.current?.showModal();if(!info&&panel.current?.open)panel.current.close()},[info]);
 const choose=(id:string)=>stage.current?.go(id);
 const current=data?.views.find(v=>v.id===pose);
 const icon=(label:string,node:React.ReactNode,action:()=>void,disabled=false)=><button type="button" title={label} aria-label={label} onClick={action} disabled={disabled}>{node}</button>;
 return <main className={s.shell} ref={frame} aria-labelledby="facade-title">
 <div className={s.scene} ref={box}/>
 {(!data||error)&&<div className={s.poster} style={{backgroundImage:"url('/selvi-cephe/kapak.webp')"}}/>}
 <header className={s.head}><Link prefetch={false} className={s.back} href="/sanal-tur" title="Sanal tur kataloğuna dön" aria-label="Sanal tur kataloğuna dön"><ArrowLeft size={18}/></Link><div><div className={s.kicker}><span/> MİMARİ İNCELEME</div><h1 id="facade-title">Mustafa Selvi <i>/</i> Dış cephe</h1></div></header>
 <div className={s.tools}>{icon(late?'Gündüz ışığına geç':'Akşam ışığına geç',late?<Sunset/>:<Sun/>,()=>{stage.current?.light(!late);setLate(!late)},!data)}
 <button ref={infoButton} type="button" aria-label="Model bilgisi" title="Model bilgisi" onClick={()=>setInfo(true)}><Info/></button>
 <button type="button" aria-label={expanded?'Tam ekrandan çık':'Tam ekran'} title="Tam ekran" onClick={async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await frame.current?.requestFullscreen?.()}catch{/* Browser UI can disallow full screen. */}}}>{expanded?<Minimize/>:<Maximize/>}</button></div>
 <div className={s.status} aria-live="polite" hidden={!!data&&!error}>{error?<><span>{error}</span><div><button onClick={()=>setAttempt(n=>n+1)}>Yeniden aç</button><a href="/selvi-cephe/kapak.webp">Cephe görseli <MoveUpRight size={14}/></a></div></>:<><i/>{status}</>}</div>
 <div className={s.controls} aria-label="Kamera kontrolleri">{icon('Sola döndür',<ChevronLeft/>,()=>stage.current?.orbit(-.22,0),!data)}{icon('Sağa döndür',<ChevronRight/>,()=>stage.current?.orbit(.22,0),!data)}<span/>{icon('Yaklaş',<Plus/>,()=>stage.current?.zoom(.82),!data)}{icon('Uzaklaş',<Minus/>,()=>stage.current?.zoom(1.22),!data)}{icon('Genel görünüme dön',<RotateCcw/>,()=>data&&choose(data.views[0].id),!data)}</div>
 <footer className={s.dock}><div className={s.section}><div className={s.readout}><span className={s.mark}/>{current?.name??(data?'Serbest yörünge':'Dış cephe')} <span className={s.divider}>/</span><span className={s.sub}>{current?.description??'Sürükleyerek binanın çevresinde dönün'}</span></div><div className={s.fps} aria-label="Çizim durumu">{fps?fps+' FPS':'Durağan'}</div></div>
 <nav aria-label="Cephe bakışları" className={s.views}>{data?.views.map((view,i)=><button key={view.id} onClick={()=>choose(view.id)} aria-pressed={pose===view.id} title={view.description}><small>{String(i+1).padStart(2,'0')}</small>{view.name}</button>)}</nav></footer>
 <dialog ref={panel} className={s.info} aria-labelledby="model-info" onCancel={()=>setInfo(false)} onClose={()=>{setInfo(false);infoButton.current?.focus()}} onClick={e=>{if(e.target===panel.current)setInfo(false)}}>
 <div><div className={s.dialoghead}><Building2 size={18}/><span>PROJE NOTU</span><button aria-label="Kapat" onClick={()=>setInfo(false)}><X size={19}/></button></div><h2 id="model-info">Dış cepheyi okurken</h2><p><strong>Katlar</strong>{data?.floor??'Model bilgisi hazırlanıyor.'}</p><p><strong>Zemin kat</strong>{data?.usage??'Kaynak: mimari pafta.'}</p>{data?.notes.map((n,i)=><p key={i}>{n}</p>)}<p><strong>Gezinme</strong>Sürükleyerek dönün. Tekerlekle veya iki parmakla yaklaşın. Detaya çift tıklayarak odaklanın. Klavyede sahneyi seçtikten sonra okları ve +/− tuşlarını kullanın.</p><small>Gökyüzü: <a href="https://polyhaven.com/a/kloppenheim_06_puresky" target="_blank" rel="noreferrer">Poly Haven · CC0</a>. Parselin gerçek çevre fotoğrafı değildir.</small></div></dialog>
 </main>;
}