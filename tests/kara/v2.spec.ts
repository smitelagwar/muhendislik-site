import { test, expect } from "@playwright/test";
import { inPolygon, walker, type Manifest, type Point2 } from "../../src/lib/sanal-tur/suheyla-kara/manifest";
import { mayPlace } from "../../src/lib/sanal-tur/suheyla-kara/edit";

const routes = "/sanal-tur/proje/suheyla-kara";
test("FPS mode uses actual pointer lock, movement and Escape; HUD reports measured frames", async ({page}, info) => {
  test.skip(Boolean(info.project.use.isMobile),"Desktop Mouse / Pointer Lock");
  await page.goto(routes+"/normal?oda=ortak-kat-holu");
  const scene=page.locator("[data-kara-state]");
  const canvas=page.locator("canvas");
  await expect(scene).toHaveAttribute("data-kara-state","ready",{timeout:23000});
  await expect(page.getByText("FPS",{exact:false}).first()).toBeVisible();
  await page.getByRole("button",{name:"FPS yürüyüşü"}).click();
  await expect(page.locator("[data-kara-fps]")).toHaveAttribute("data-kara-fps",/^[1-9][0-9]*$/,{timeout:6000});
  await expect(scene).toHaveAttribute("data-kara-lock","true");
  expect(await page.evaluate(()=>document.pointerLockElement?.tagName)).toBe("CANVAS");
  const position=await canvas.getAttribute("data-kara-x");
  const yaw=await canvas.getAttribute("data-kara-yaw");
  const b=await canvas.boundingBox();
  if(!b)throw Error("Sahne alanı yok");
  await page.mouse.move(b.width/2+70,b.height/2,{steps:5});
  await expect(canvas).not.toHaveAttribute("data-kara-yaw",yaw??"");
  await page.keyboard.down("KeyW");
  await page.waitForTimeout(650);
  await page.keyboard.up("KeyW");
  await expect(canvas).not.toHaveAttribute("data-kara-x",position??"");
  await page.keyboard.press("Escape");
  await expect(scene).toHaveAttribute("data-kara-lock","false");
  await expect(page.getByRole("button",{name:"Kat planını aç"})).toBeVisible();
  await page.getByRole("button",{name:"Kat planını aç"}).click();
  const stable=await canvas.getAttribute("data-kara-x");
  await page.keyboard.down("KeyW");
  await page.waitForTimeout(400);
  await page.keyboard.up("KeyW");
  await expect(canvas).toHaveAttribute("data-kara-x",stable??"");
});
test("only first zone loads by default; real second room geometry loads on demand", async ({page}) => {
  const sectors = new Set<string>();
  page.on("request", req=>{
    const unit=new URL(req.url()).pathname.match(/furniture-(d[0-9]+)-[a-f0-9]{16}\.glb$/)?.[1]; if(unit)sectors.add(unit);
  });
  await page.goto(routes+"/normal");
  await expect(page.locator("[data-kara-state]")).toHaveAttribute("data-kara-state","ready",{timeout:25000});
  expect([...sectors]).toEqual(["d7"]);
  await page.getByLabel("Oda",{exact:true}).selectOption("d8-banyo");
  await expect(page).toHaveURL(/oda=d8-banyo/,{timeout:16000});
  await expect(page.locator("[data-kara-room]")).toHaveAttribute("data-kara-room","d8-banyo");
  expect(sectors.has("d8")).toBe(true);
  expect(sectors.size).toBe(2);
});
test("electrical phase assets are lazy and a documented circuit replays the schematic", async ({page}, info) => {
  test.skip(Boolean(info.project.use.isMobile),"Desktop circuit ruler");
  const phaseAssets = new Set<string>();
  page.on("request", req=>{const n=new URL(req.url()).pathname;if(/electrical-(slab|finish)-/.test(n))phaseAssets.add(n);});
  await page.goto(routes+"/elektrik?oda=d7-salon");
  await expect(page.locator("[data-kara-state]")).toHaveAttribute("data-kara-state","ready",{timeout:23000});
  expect(phaseAssets.size).toBe(0);
  await page.getByRole("button",{name:/Tabliye/}).first().click();
  await expect(page.getByRole("button",{name:/Tabliye/}).first()).toHaveAttribute("aria-pressed","true",{timeout:14000});
  expect([...phaseAssets].some(n=>n.includes("electrical-slab"))).toBe(true);
  expect([...phaseAssets].some(n=>n.includes("electrical-finish"))).toBe(false);
  await page.getByRole("button",{name:/Hatları incele/}).first().click();
  const dialog=page.getByRole("dialog",{name:"Hatları incele"});
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Daire / tablo").selectOption("d7");
  await expect(dialog.getByRole("group",{name:"Devre seçimi"}).getByRole("button").first()).toBeVisible({timeout:9000});
  const replay=dialog.getByRole("button",{name:"İzi oynat"});
  await expect(replay).toBeEnabled();
  await replay.click();
  await expect(dialog.locator("svg polyline").first()).toBeVisible();
  await expect(dialog.getByText(/pafta izidir/)).toBeVisible();
});

test("an unverified T8 L9 has no borrowed endpoint or 3D action", async ({page}) => {
  await page.goto(routes+"/elektrik?oda=d8-salon");
  await expect(page.locator("[data-kara-state]")).toHaveAttribute("data-kara-state","ready",{timeout:25000});
  await page.getByRole("button",{name:/Hatları incele/}).first().click();
  const d=page.getByRole("dialog",{name:"Hatları incele"});
  await d.getByLabel("Daire / tablo").selectOption("d8");
  const l9=d.getByRole("button").filter({hasText:/L9\s*T8/}).first();
  await expect(l9).toBeVisible({timeout:10000});
  await l9.click();
  await expect(d.getByText(/Bu linye için paftada doğrulanabilir son uç yok/)).toBeVisible();
  await expect(d.getByRole("button",{name:/İzi oynat/})).toBeDisabled();
  await expect(d.getByRole("button",{name:/3B konuma bak/})).toHaveCount(0);
  await expect(d.getByRole("combobox",{name:"Bu linyenin sortileri"})).toHaveValue("");
});

test("local editable furniture can be rotated, placed and undone without server writes", async ({page,request}, info) => {
  test.skip(Boolean(info.project.use.isMobile),"Desktop editor gestures");
  await page.goto(routes+"/normal?oda=d7-salon");
  const seen: string[]=[];
  page.on("request", r=>{if(!["GET","HEAD","OPTIONS"].includes(r.method()))seen.push(r.url());});
  await expect(page.locator("[data-kara-state]")).toHaveAttribute("data-kara-state","ready",{timeout:24000});
  await page.getByRole("button",{name:/Düzenle/}).click();
  const selector=page.getByRole("combobox",{name:"Eşya seç"});
  await expect(selector).toBeVisible();
  const manifest=(await (await request.get("/suheyla-kara/manifest.json")).json()) as Manifest;
  const room=manifest.rooms.find((r)=>r.id==="d7-salon")!;
  const eye=room.viewCamera?.position??[room.spawn[0],room.spawn[1]+1.64,room.spawn[2]];
  const c=page.locator("canvas");
  const live=await c.evaluate((x)=>({x:Number(x.dataset.karaX),z:Number(x.dataset.karaZ),yaw:Number(x.dataset.karaYaw),pitch:Number(x.dataset.karaPitch)}));
  const allowed=new Set(await selector.locator("option").evaluateAll((els)=>els.map((o)=>(o as HTMLOptionElement).value)));
  const within=(p:Point2)=>!!room.roomOutline?.some(r=>inPolygon(p,r.outer)&&!r.holes.some(h=>inPolygon(p,h)));
  const shape=manifest.obstacles.filter(o=>allowed.has(o.id)).map((o)=>{
    const xs=o.footprint.map(p=>p[0]),zs=o.footprint.map(p=>p[1]);
    const minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);
    return {o,c:[(minX+maxX)/2,(minZ+maxZ)/2] as Point2, r:Math.hypot(maxX-minX,maxZ-minZ)/2};
  }).filter(o=>within(o.c)).sort((a,b)=>a.r-b.r);
  const item=shape[0];
  expect(item).toBeTruthy();
  const stand=walker(manifest.triangles,manifest.obstacles.filter(o=>o.id!==item.o.id),true);
  const bare=walker(manifest.triangles,[],true,0);
  const turn=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
  let target:Point2|undefined;let best=Infinity;
  const r=item.r+.18;
  for(let x=live.x-2.7;x<live.x+2.7;x+=.11)for(let z=live.z-2.7;z<live.z+2.7;z+=.11){
    const dist=Math.hypot(x-live.x,z-live.z);
    if(dist<1.05||dist>2.6||Math.hypot(x-item.c[0],z-item.c[1])<.35||!within([x,z]))continue;
    const outline:[[number,number],[number,number],[number,number],[number,number]]=[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]];
    if(!mayPlace(item.o.id,outline,bare,manifest.obstacles,manifest.doorFences??[]))continue;
    let visible=true;
    for(let k=1;k<9;k++)if(!stand([live.x+(x-live.x)*k/9,live.z+(z-live.z)*k/9]))visible=false;
    if(!visible)continue;
    const angle=turn(Math.atan2(-(x-live.x),-(z-live.z))-live.yaw);
    const score=Math.abs(angle)+.21*Math.abs(dist-1.6);
    if(score<best){best=score;target=[x,z];}
  }
  expect(target).toBeTruthy();
  if(!target)throw Error("Güvenli gerçek yerleşim alanı yok");
  await selector.selectOption(item.o.id);
  await expect(page.getByRole("button",{name:"Eşyayı bırak"})).toBeVisible();
  await c.focus(); await page.keyboard.press("KeyR");
  const wantedYaw=Math.atan2(-(target[0]-live.x),-(target[1]-live.z));
  const wantedPitch=Math.atan2(-eye[1],Math.hypot(target[0]-live.x,target[1]-live.z));
  const b=await c.boundingBox(); if(!b)throw Error("Sahne alanı yok");
  for(let i=0;i<5;i++){
    const angles=await c.evaluate(x=>[Number(x.dataset.karaYaw),Number(x.dataset.karaPitch)]);
    const dx=Math.max(-240,Math.min(240,turn(angles[0]-wantedYaw)/.0035));
    const dz=Math.max(-190,Math.min(190,(angles[1]-wantedPitch)/.0038));
    if(Math.hypot(dx,dz)<6)break;
    const x=b.width/2,y=b.height/2;
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y+dz,{steps:9});await page.mouse.up();
    await page.waitForTimeout(295);
  }
  await c.focus();await page.keyboard.press("KeyE");
  await expect(page.getByText("Yerleşim bu tarayıcıya kaydedildi.",{exact:true})).toBeVisible({timeout:6500});
  const saved=await page.evaluate((rev)=>JSON.parse(localStorage.getItem("sanal-tur.suheyla-kara.layout."+rev)??"[]"),manifest.revision);
  expect(saved.some((x:{id:string;rotation:number})=>x.id===item.o.id&&Math.abs(x.rotation)>.4)).toBe(true);
  await page.keyboard.press("Control+z");
  await expect(page.getByText("Son hareket geri alındı.",{exact:true})).toBeVisible();
  const undone=await page.evaluate((rev)=>JSON.parse(localStorage.getItem("sanal-tur.suheyla-kara.layout."+rev)??"[]"),manifest.revision);
  expect(undone).toEqual([]);
  await page.getByRole("button",{name:"Son hareketi yinele"}).click();
  const afterRedo=await page.evaluate((rev)=>JSON.parse(localStorage.getItem("sanal-tur.suheyla-kara.layout."+rev)??"[]"),manifest.revision);
  expect(afterRedo).toEqual(saved);
  await page.getByRole("button",{name:"Eşyayı pafta konumuna döndür"}).click();
  await expect(page.getByText("Eşya pafta konumuna döndü.",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Son hareketi geri al"}).click();
  await page.getByRole("button",{name:"Tüm kişisel düzeni sıfırla"}).click();
  const afterReset=await page.evaluate((rev)=>localStorage.getItem("sanal-tur.suheyla-kara.layout."+rev),manifest.revision);
  expect(afterReset).toBeNull();
  expect(seen.filter((x)=>x.includes("/api/sanal-tur"))).toEqual([]);
});
test("the actual structural viewport identifies a real beam and its CAD section", async ({page,request}, info) => {
  test.skip(Boolean(info.project.use.isMobile),"Desktop pointer inspection");
  await page.goto(routes+"/santiye?oda=ortak-kat-holu");
  await expect(page.locator("[data-kara-state]")).toHaveAttribute("data-kara-state","ready",{timeout:26000});
  const canvas=page.locator("canvas");
  const carrier=page.getByRole("button",{name:"Yalnız taşıyıcılar"});
  await carrier.click(); await expect(carrier).toHaveAttribute("aria-pressed","true");
  const manifest=(await (await request.get("/suheyla-kara/manifest.json")).json()) as Manifest;
  const evidence=await (await request.get("/suheyla-kara/"+manifest.assets.structure.file)).body();
  const gltf=JSON.parse(evidence.toString("utf8",20,20+evidence.readUInt32LE(12)));
  const room=manifest.rooms.find((r)=>r.id==="ortak-kat-holu")!;
  const [x,y,z]=room.viewCamera?.position??[room.spawn[0],room.spawn[1]+1.64,room.spawn[2]];
  const [yaw,pitch,fov]=await canvas.evaluate((c)=>[Number(c.dataset.karaYaw),Number(c.dataset.karaPitch),Number(c.dataset.karaFov)]);
  const box=await canvas.boundingBox();
  if(!box)throw Error("Sahne alanı yok");
  const c=Math.cos(yaw),s=Math.sin(yaw),cy=Math.cos(pitch),sy=Math.sin(pitch);
  const tan=Math.tan(fov*Math.PI/360);
  type V=[number,number,number];
  type Target={ label:string; point:V; sx:number; sy:number; depth:number };
  const targets:Target[]=[];
  for(const n of gltf.nodes){
    if(n.extras?.karaLayer!=="beam"||!n.extras?.karaId)continue;
    const primitive=gltf.meshes[n.mesh]?.primitives?.[0];
    if(!primitive)continue;
    const a=gltf.accessors[primitive.attributes.POSITION];
    if(!a?.min||!a?.max)continue;
    for(const u of [.25,.50,.75])for(const v of [.28,.5,.72]){
      const p:V=[a.min[0]*(1-u)+a.max[0]*u,a.min[1]+.012,a.min[2]*(1-v)+a.max[2]*v];
      const dx=p[0]-x,dy=p[1]-y,dz=p[2]-z;
      const depth=-s*cy*dx+sy*dy-c*cy*dz;
      const right=c*dx-s*dz, up=s*sy*dx+cy*dy+c*sy*dz;
      if(depth<.56||depth>5.6)continue;
      const sx=right/(depth*tan*(box.width/box.height)),syi=up/(depth*tan);
      if(Math.abs(sx)>.76||Math.abs(syi)>.89)continue;
      targets.push({label:n.extras.karaId,point:p,sx,sy:syi,depth});
    }
  }
  targets.sort((a,b)=>a.depth-b.depth);
  expect(targets.length).toBeGreaterThan(0);
  let observed:Target|undefined;
  const badge=page.locator('[data-structure-layer="beam"]');
  for(const target of targets.slice(0,55)){
    await page.mouse.move(box.x+box.width*(.5+target.sx*.5),box.y+box.height*(.5-target.sy*.5));
    await page.waitForTimeout(115);
    if(await badge.getAttribute("data-structure-id",{timeout:160}).catch(()=>null)===target.label){
      observed=target;break;
    }
  }
  expect(observed,"No real rendered beam matched the ray to cleaned CAD identity").toBeTruthy();
  if(!observed)throw Error("Kiriş ışını bulunamadı");
  await expect(badge).toContainText(/K[0-9]+/);
  await expect(badge).toContainText(/Betonarme.+Pafta kesiti/);
  const wantYaw=Math.atan2(-(observed.point[0]-x),-(observed.point[2]-z));
  const wantPitch=Math.atan2(observed.point[1]-y,Math.hypot(observed.point[0]-x,observed.point[2]-z));
  const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
  for(let i=0;i<4;i++){
    const q=await canvas.evaluate(c=>[Number(c.dataset.karaYaw),Number(c.dataset.karaPitch)]);
    const dx=Math.max(-220,Math.min(220,wrap(q[0]-wantYaw)/.0035));
    const dy=Math.max(-180,Math.min(180,(q[1]-wantPitch)/.0038));
    if(Math.hypot(dx,dy)<4)break;
    const sx=box.x+box.width*.5,sy=box.y+box.height*.5;
    await page.mouse.move(sx,sy);await page.mouse.down();await page.mouse.move(sx+dx,sy+dy,{steps:6});await page.mouse.up();
    await page.waitForTimeout(230);
  }
  await page.getByRole("button",{name:"FPS yürüyüşü"}).click();
  await expect(page.locator("[data-kara-state]")).toHaveAttribute("data-kara-lock","true");
  await page.keyboard.press("KeyE");
  await expect(badge).toHaveAttribute("data-structure-id",observed.label,{timeout:2400});
  await page.keyboard.press("Escape");
});
