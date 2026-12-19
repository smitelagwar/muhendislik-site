import { expect, test } from "@playwright/test";
import type { Manifest, Point3 } from "../../src/lib/sanal-tur/suheyla-kara/manifest";

const base="/sanal-tur/proje/suheyla-kara";
const scene="[data-kara-state]";
const ready=(page:import("@playwright/test").Page)=>expect(page.locator(scene)).toHaveAttribute("data-kara-state","ready",{timeout:28_000});
const stage=async(request:import("@playwright/test").APIRequestContext)=>{
  const res=await request.get("/suheyla-kara/manifest.json"); expect(res.ok()).toBeTruthy(); return await res.json() as Manifest;
};

test("source balcony viewpoint is immobile; explicit variant and picker safely return to Pafta",async({page,request})=>{
  await page.goto(base+"/normal?oda=d7-balkon");await ready(page);
  await expect(page.locator(scene)).toHaveAttribute("data-kara-layout","pafta");
  const canvas=page.locator("canvas"),room=page.locator("[data-kara-room]"),picker=page.getByLabel("Oda",{exact:true});
  const defaultZ=await canvas.getAttribute("data-kara-z");
  await expect(canvas).toHaveAttribute("data-kara-view-only","true");
  await expect(page.getByText(/Pafta yerleşiminde bu turda geçiş kapalı/).first()).toBeVisible();
  await canvas.focus();await page.keyboard.down("w");await page.waitForTimeout(400);await page.keyboard.up("w");
  await expect(canvas).toHaveAttribute("data-kara-z",defaultZ??"");
  await picker.selectOption("d7-salon");
  await expect(room).toHaveAttribute("data-kara-room","d7-salon");
  await expect(canvas).toHaveAttribute("data-kara-view-only","false");
  const m=await stage(request);
  const opening=m.rooms.find(x=>x.id==="d7-salon")?.viewCamera?.position;
  if(!opening)throw Error("D7’nin onaylı açılış konumu eksik.");
  await expect.poll(async()=>Number(await canvas.getAttribute("data-kara-x"))).toBeCloseTo(opening[0],2);
  await page.getByRole("button",{name:"Gezilebilir düzen (öneri)"}).click();
  await expect(page.locator(scene)).toHaveAttribute("data-kara-layout","gezilebilir-oneri");
  await picker.selectOption("d7-balkon");
  await expect(room).toHaveAttribute("data-kara-room","d7-balkon");
  await expect(canvas).toHaveAttribute("data-kara-view-only","false");
  await page.getByRole("button",{name:"Pafta düzenine dön"}).click();
  await expect(page.getByText(/önce salona geri geç/i)).toBeVisible();
  await expect(page.locator(scene)).toHaveAttribute("data-kara-layout","gezilebilir-oneri");
  await picker.selectOption("d7-salon");
  await expect(room).toHaveAttribute("data-kara-room","d7-salon");
  await page.getByRole("button",{name:"Pafta düzenine dön"}).click();
  await expect(page.locator(scene)).toHaveAttribute("data-kara-layout","pafta");
  await expect(canvas).toHaveAttribute("data-kara-view-only","false");
});

test("exact normal and raw witness viewpoints identify the real selected surfaces",async({page,request},info)=>{
  test.skip(Boolean(info.project.use.isMobile),"Desktop exact center E geometry; separate touch checks");
  test.setTimeout(90_000);
  const m=await stage(request);
  const pairs=Object.entries(m.structuralWitnesses??{});
  expect(pairs).toHaveLength(5);
  for(const [room,w] of pairs)for(const mode of ["normal","santiye"] as const){
    await page.goto(base+"/"+mode+"?oda="+room);
    await ready(page);
    const canvas=page.locator("canvas");
    if(mode==="normal"){
      const natural=m.rooms.find(r=>r.id===room)?.viewCamera?.position;
      expect(natural).toBeTruthy();
      await expect.poll(async()=>Number(await canvas.getAttribute("data-kara-x"))).toBeCloseTo(natural![0],2);
    }
    await page.getByRole("button",{name:"Tavana bak"}).click();
    await expect.poll(async()=>Number(await canvas.getAttribute("data-kara-x"))).toBeCloseTo(w.position[0],2);
    const [x,y,z]=w.position,[tx,,tz]=w.target as Point3;
    const expectedPitch=Math.atan2((mode==="normal"?w.finishSoffitM:w.rawSoffitM)-.001-y,Math.hypot(tx-x,tz-z));
    await expect.poll(async()=>Number(await canvas.getAttribute("data-kara-pitch"))).toBeCloseTo(expectedPitch,2);
    await canvas.focus();await page.keyboard.press("e");
    const pick=page.locator("[data-structure-id]");
    await expect(pick).toHaveAttribute("data-structure-id",w.cadId,{timeout:4500});
    await expect(pick.locator("[data-kara-inspected-surface]")).toHaveAttribute("data-kara-inspected-surface",mode==="normal"?"finish":"raw");
  }
});

test("separate 3D/top structural plan filters actual model and decodes near-look gallery",async({page,request})=>{
  const m=await stage(request);
  expect(m.structuralShots).toHaveLength(5);
  await page.goto(base+"/tasiyici");
  await expect(page.locator("[data-kara-structural]")).toHaveAttribute("data-kara-structural","ready",{timeout:28_000});
  await page.getByRole("button",{name:"Üstten",exact:true}).click();
  await expect(page.getByRole("button",{name:"Üstten",exact:true})).toHaveAttribute("aria-pressed","true");
  await page.getByRole("combobox",{name:"Görünüm alanı"}).selectOption("d7");
  const walls=page.getByRole("checkbox",{name:"Dolgu duvarlar"});
  await walls.uncheck();await expect(walls).not.toBeChecked();
  await page.getByRole("button",{name:"Yakın bakışlar"}).click();
  const modal=page.getByRole("dialog",{name:"Taşıyıcı yakın bakışları"});await expect(modal).toBeVisible();
  const displayed:string[]=[];
  for(let i=0;i<5;i++){
    const photo=modal.getByRole("img");
    await expect(photo).toBeVisible();
    const decoded=await photo.evaluate(async(e:HTMLImageElement)=>{await e.decode();return [e.currentSrc,e.naturalWidth,e.naturalHeight] as const;});
    expect(decoded[1]).toBeGreaterThan(500);expect(decoded[2]).toBeGreaterThan(300);
    expect(displayed).not.toContain(decoded[0]);displayed.push(decoded[0]);
    if(i<4)await modal.getByRole("button",{name:"Sonraki yakın bakış"}).click();
  }
  await modal.getByRole("button",{name:"Yakın bakışları kapat"}).click();
  await page.getByRole("button",{name:"Görünümü sıfırla"}).click();
  await expect(page.getByRole("combobox",{name:"Görünüm alanı"})).toHaveValue("");
  await expect(walls).toBeChecked();
  await expect(page.getByRole("button",{name:"3B görünüm",exact:true})).toHaveAttribute("aria-pressed","true");
});

test("temporary furnishing visibility is reversible; the natural R4 gallery remains separate",async({page,request})=>{
  const m=await stage(request);
  expect(m.shots).toHaveLength(5);
  await page.goto(base+"/normal?oda=d7-salon");await ready(page);
  const canvas=page.locator("canvas"),before=await canvas.getAttribute("data-kara-x");
  await page.getByRole("button",{name:"Tefrişi gizle"}).click();
  await expect(canvas).toHaveAttribute("data-kara-furnishing","false");
  await expect(canvas).toHaveAttribute("data-kara-x",before??"");
  await page.getByRole("button",{name:"Tefrişi göster"}).click();
  await expect(canvas).toHaveAttribute("data-kara-furnishing","true");
  await page.getByRole("button",{name:"Render galerisi"}).click();
  const dialog=page.getByRole("dialog",{name:"Render galerisi"});
  await expect(dialog.getByRole("img")).toHaveAttribute("src",/gallery-d7-salon-/);
  const width=await dialog.getByRole("img").evaluate(async(e:HTMLImageElement)=>{await e.decode();return e.naturalWidth;});
  expect(width).toBeGreaterThan(500);
});
