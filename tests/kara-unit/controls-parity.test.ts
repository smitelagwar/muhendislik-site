import { strict as assert } from "node:assert";
import { test } from "node:test";
import { createControls, type KaraAction } from "../../src/lib/sanal-tur/suheyla-kara/input";

class Surface extends EventTarget {
  clientWidth = 800;
  classList = { add() {}, remove() {} };
  style = { setProperty() {}, removeProperty() {} };
  closest() {return null;}
  setPointerCapture() {}
  focus() {}
  getBoundingClientRect() { return { left: 0, top: 0, width: 800, height: 600 }; }
}
function fire(el: EventTarget, type: string, props: Record<string, unknown>) {
  const ev=Object.assign(new Event(type,{cancelable:true}),props);
  el.dispatchEvent(ev);return ev;
}
test("input parity: distinct strafe/turn, M/B, editor priority, scroll, shift travel, two thumbs, pause",()=>{
  const win=new EventTarget(), doc=Object.assign(new EventTarget(),{pointerLockElement:null as Surface|null,hidden:false,exitPointerLock(){this.pointerLockElement=null;}});
  const old=Object.getOwnPropertyDescriptors(globalThis);
  Object.assign(globalThis,{window:win,document:doc,HTMLElement:Surface});
  const abort=new AbortController(), c=new Surface(), s=new Surface();
  let editing=false, interrupts=0;
  const actions:KaraAction[]=[],wheels:number[]=[],travels:number[][]=[],turns:number[][]=[];
  const controls=createControls({signal:abort.signal,canvas:c as unknown as HTMLCanvasElement,stick:s as unknown as HTMLDivElement,
    locked(){},unavailable(){},editing:()=>editing,action:a=>actions.push(a),wheel:n=>wheels.push(n),
    travel:(x,y)=>travels.push([x,y]),turn:(y,p)=>turns.push([y,p]),interrupt:()=>{interrupts++;}});
  const key=(code:string,up=false)=>fire(win,up?"keyup":"keydown",{code});
  const pt=(kind:string,id:number,x:number,y:number,type="touch",extra:Record<string,unknown>={})=>
    fire(c,kind,{pointerId:id,pointerType:type,button:0,clientX:x,clientY:y,...extra});
  try {
    key("KeyA");key("ArrowRight");key("ShiftLeft");key("ArrowUp");
    assert.deepEqual(controls.move(),{side:-1,ahead:1,yaw:-1,rotation:0,sprint:true});
    for(const k of ["KeyA","ArrowRight","ShiftLeft","ArrowUp"])key(k,true);
    key("KeyM");key("KeyB");editing=true;key("KeyE");key("KeyQ");key("KeyR");key("KeyX");
    assert.deepEqual(actions,["map","editor","inspect","rotateBack","rotate","cancelEdit"]);
    assert.equal(controls.move().rotation,0);
    editing=false;assert.equal(fire(c,"wheel",{deltaY:-25}).defaultPrevented,true);
    assert.equal(fire(c,"wheel",{deltaY:3,ctrlKey:true}).defaultPrevented,false);
    assert.deepEqual(wheels,[1]);
    pt("pointerdown",1,520,340,"mouse",{shiftKey:true});pt("pointerup",1,520,340,"mouse",{shiftKey:true});
    assert.deepEqual(travels,[[520,340]]);
    editing=true;doc.pointerLockElement=c;
    pt("pointerdown",8,100,200,"mouse",{shiftKey:true});assert.equal(actions.at(-1),"inspect");assert.equal(travels.length,1);
    editing=false;pt("pointerdown",8,100,200,"mouse",{shiftKey:true});assert.deepEqual(travels.at(-1),[400,300]);
    doc.pointerLockElement=null;
    pt("pointerdown",2,180,300);pt("pointermove",2,180,249);
    pt("pointerdown",3,685,300);pt("pointermove",3,710,302);
    assert.equal(controls.move().ahead,1);assert.ok(turns.at(-1)![0]<0);
    pt("pointerup",2,180,249);assert.equal(controls.move().ahead,0);
    pt("pointermove",3,720,310);assert.equal(turns.length,2);
    pt("pointercancel",3,720,310);
    key("KeyD");controls.pause(true);assert.equal(controls.move().side,0);
    key("KeyW");fire(c,"wheel",{deltaY:1});assert.equal(controls.move().ahead,0);assert.deepEqual(wheels,[1]);assert.ok(interrupts>0);
    controls.pause(false);key("ArrowLeft");assert.equal(controls.move().yaw,1);
    fire(win,"blur",{});assert.equal(controls.move().yaw,0);
    abort.abort();key("KeyW");assert.equal(controls.move().ahead,0);
  } finally {
    abort.abort();for(const name of ["window","document","HTMLElement"] as const){
      if(old[name])Object.defineProperty(globalThis,name,old[name]!);else Reflect.deleteProperty(globalThis,name);
    }
  }
});
