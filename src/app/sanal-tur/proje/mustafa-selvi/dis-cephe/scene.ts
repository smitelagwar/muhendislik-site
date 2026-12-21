export type Triplet=[number,number,number];
export type View={id:string;name:string;description:string;eye:Triplet;target:Triplet;fit?:boolean};
export type Facade={version:string;model:string;sky:string;grade:number;views:View[];notes:string[];floor:string;usage:string};
export type Hooks={progress:(note:string)=>void;loaded:(m:Facade)=>void;pose:(id:string)=>void;fps:(n:number)=>void;error:(message:string)=>void};
export type CameraMemory={id:string;position:number[];target:number[];late:boolean;site?:boolean;axes?:boolean};
export type Stage={snapshot:()=>CameraMemory|null;stop:()=>void;go:(id:string)=>void;light:(late:boolean)=>void;site:(show:boolean)=>void;axes:(show:boolean)=>void;zoom:(factor:number)=>void;orbit:(a:number,e:number)=>void};

import {mount as build} from './renderer.js';
export function mount(box:HTMLDivElement,h:Hooks,initialId:string,saved:CameraMemory|null=null):Stage{return build(box,h,initialId,saved)}
