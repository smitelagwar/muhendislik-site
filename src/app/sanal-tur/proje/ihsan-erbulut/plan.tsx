"use client";

import { useMemo } from "react";
import type { Category, ElectricalDevice, Manifest, Room } from "@/lib/sanal-tur/ihsan-erbulut/manifest";
import type { Track } from "@/lib/sanal-tur/ihsan-erbulut/details";
import styles from "../suheyla-kara/kara.module.css";

export type MapMarker = { x: number; z: number; yaw: number; pitch: number };
export const circuitColors: Record<Category,string> = { kuvvetli:"#ff9c59", zayif:"#74ddff", aydinlatma:"#ffda57" };

export function KaraMap({manifest, room, marker, mini = false, devices = [], tracks = [], replay = 0, category = "kuvvetli", selected}: {
  manifest: Manifest; room: Room; marker: MapMarker | null; mini?: boolean;
  devices?: ElectricalDevice[]; tracks?: Track[]; replay?: number; category?: Category; selected?: string;
}) {
  const [viewBox, paths, surfaces] = useMemo(() => {
    let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
    const polygons = manifest.rooms.flatMap((r) => r.roomOutline?.map((o) => ({
      id:r.id, unit:r.unit,
      d:[o.outer,...o.holes].map((p)=>"M"+p.map(([x,z])=>{
        minX=Math.min(minX,x);minZ=Math.min(minZ,z);maxX=Math.max(maxX,x);maxZ=Math.max(maxZ,z);
        return x.toFixed(3)+","+z.toFixed(3);
      }).join("L")+"Z").join(""),
    })) ?? []);
    const tri=manifest.triangles.map((a)=>"M"+a.map(([x,z])=>{
      minX=Math.min(minX,x);minZ=Math.min(minZ,z);maxX=Math.max(maxX,x);maxZ=Math.max(maxZ,z);
      return x.toFixed(3)+","+z.toFixed(3);
    }).join("L")+"Z").join("");
    return [[minX-.6,minZ-.6,maxX-minX+1.2,maxZ-minZ+1.2].join(" "),polygons,tri] as const;
  },[manifest.rooms,manifest.triangles]);
  return <svg viewBox={viewBox} className={mini?styles.miniPlan:styles.largePlan} role={mini?undefined:"img"}
    aria-hidden={mini||undefined} aria-label={mini?undefined:"Kat dolaşımı ve gösterilen elemanlar"}>
    <path d={surfaces} fill={paths.length?"#52615e":"#9aa5a0"} fillRule="nonzero" />
    {paths.map((p,i)=><path key={i} d={p.d} fill={p.id===room.id?"#cafe7a":p.unit===room.unit?"#8da46d":"#293331"}
      fillRule="evenodd" stroke={p.unit===room.unit?"#c1d9ab":"#98a59d"} strokeWidth={mini?".10":".06"} />)}
    {tracks.map((t)=><g key={t.id}>
      <polyline points={t.points.map(([x,z])=>x+","+z).join(" ")} fill="none" stroke={circuitColors[category]}
        strokeWidth=".14" strokeDasharray=".20 .12" opacity=".65"/>
      {replay>0&&<polyline key={replay} points={t.points.map(([x,z])=>x+","+z).join(" ")} fill="none"
        stroke={circuitColors[category]} className={styles.track} strokeWidth=".24" pathLength="100"/>}
    </g>)}
    {devices.map((d)=><circle key={d.id} cx={d.planPosition[0]} cy={d.planPosition[2]} r={selected===d.id?".26":".12"}
      fill={circuitColors[d.category]} opacity={d.render3D?1:.74} stroke={selected===d.id?"white":"none"}/>)}
    <g transform={"translate("+(marker?.x??room.spawn[0])+" "+(marker?.z??room.spawn[2])+")"}>
      <g transform={"rotate("+(-(marker?.yaw??0)*180/Math.PI)+")"}><path d="M0 0 L-.72 -.95 L0 -1.16 L.72 -.95 Z" fill="#e9ffb5" opacity=".53"/></g>
      <circle r={mini?".49":".29"} fill="#ff914f" stroke="white" strokeWidth={mini?".17":".11"}/>
    </g>
  </svg>;
}
