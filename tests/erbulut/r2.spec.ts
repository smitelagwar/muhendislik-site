import {test,expect,type Page} from "@playwright/test";
const proj="/sanal-tur/proje/ihsan-erbulut";
const open=async(p:Page,route:string)=>{
  await p.goto(proj+route,{waitUntil:"domcontentloaded"});
  await expect(p.locator("main[data-kara-state=ready]")).toBeVisible({timeout:65000});
  await expect(p.locator("canvas")).toHaveAttribute("data-kara-x",/.+/);
};
const pose=(p:Page)=>p.locator("canvas").evaluate(e=>[+(e.dataset.karaX??0),+(e.dataset.karaZ??0),+(e.dataset.karaYaw??0),+(e.dataset.karaPitch??0)]);
test("the complete source register and common hall remain inspectable independently of circuit membership",async({page,request})=>{
  const m=await (await request.get("/ihsan-erbulut/manifest.json")).json();
  await open(page,"/elektrik?oda=ortak-hol");await page.getByRole("button",{name:/Hatları incele/}).click();
  const d=page.getByRole("dialog"),u=d.getByLabel("Daire / tablo"),c=d.getByLabel("Hat grubu");
  await expect(u).toHaveValue("ortak");
  const found=new Set<string>();
  for(const unit of await u.locator("option").evaluateAll(a=>a.map(el=>(el as HTMLOptionElement).value)))for(const g of ["kuvvetli","zayif","aydinlatma"]){
    await u.selectOption(unit);await c.selectOption(g);
    const records=d.getByLabel("Genel pafta elemanları").locator("option");
    for(const id of await records.evaluateAll(a=>a.map(el=>(el as HTMLOptionElement).value)))if(id)found.add(id);
  }
  expect([...found].sort()).toEqual(m.electrical.devices.map((v:{id:string})=>v.id).sort());
  await u.selectOption("d11");await c.selectOption("kuvvetli");
  const gr=d.getByRole("group",{name:"Devre seçimi"});await gr.getByRole("button").nth(1).click();
  await expect(d.getByLabel("Bu linyenin sortileri")).toBeVisible();
  await gr.getByRole("button",{name:/tüm pafta elemanları/i}).click();await expect(d.getByLabel("Genel pafta elemanları")).toBeVisible();
});
test("changing construction mode preserves the rotated eye and the map contains keyboard focus",async({page})=>{
  await open(page,"/normal?oda=d11-oturma");const cv=page.locator("canvas");await cv.focus();
  const start=await pose(page);await page.keyboard.down("ArrowLeft");
  try {await expect.poll(async()=>Math.abs((await pose(page))[2]-start[2])).toBeGreaterThan(.30);}finally{await page.keyboard.up("ArrowLeft");}
  await page.waitForTimeout(220);
  const before=await pose(page);await page.getByRole("navigation",{name:"Tur modu"}).locator('a[href*="/santiye"]').click();
  await expect(page.locator("main[data-kara-mode=santiye]")).toHaveAttribute("data-kara-state","ready",{timeout:65000});
  await expect.poll(async()=>Math.abs((await pose(page))[2]-before[2])).toBeLessThan(.04);
  const after=await pose(page);expect(Math.hypot(after[0]-before[0],after[1]-before[1])).toBeLessThan(.04);
  await page.getByRole("button",{name:"Kat planını aç"}).click();const d=page.getByRole("dialog");
  await d.getByRole("button",{name:"Paneli kapat"}).focus();await page.keyboard.press("Shift+Tab");
  expect(await d.evaluate(e=>e.contains(document.activeElement))).toBe(true);
  await page.keyboard.press("Escape");await expect(d).toHaveCount(0);await expect(page.getByRole("button",{name:"Kat planını aç"})).toBeFocused();
});
test("reselecting the current electrical phase cancels a slow pending phase",async({page})=>{
  await open(page,"/elektrik?oda=d11-mutfak");const g=page.getByRole("group",{name:"Tesisat görünüm evresi"});
  let unblock!:()=>void, notify!:()=>void;
  const gate=new Promise<void>(r=>unblock=r),requested=new Promise<void>(r=>notify=r);
  await page.route("**/electrical-finish-*.glb",async route=>{notify();await gate;await route.continue();});
  await g.getByRole("button",{name:/Son montaj/}).click();
  try{await requested;await g.getByRole("button",{name:/Kaba tesisat/}).click();}finally{unblock();}
  await page.waitForLoadState("networkidle");await expect(g.getByRole("button",{name:/Kaba tesisat/})).toHaveAttribute("aria-pressed","true");
  await expect(page.locator("canvas")).toHaveAttribute("data-kara-electric-backdrop","raw");
});

test("narrow phone hit targets stay below wrapped headers without changing project-wide CSS",async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await open(page,"/normal?oda=d11-mutfak");
  for(const name of ["Tavana bak","Tur ayarları"]){
    const button=page.getByRole("button",{name,exact:true});
    await expect.poll(()=>button.evaluate(o=>{
      const r=o.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      return !!hit&&o.contains(hit);
    })).toBe(true);
  }
  await page.getByRole("button",{name:"Tavana bak"}).click();
  await expect(page).toHaveURL(new RegExp("ihsan-erbulut/normal"));
});

test("per-tab quality and walking pace survive mode switches",async({page})=>{
  await open(page,"/normal?oda=d11-oturma");await page.getByRole("button",{name:"Tur ayarları"}).click();
  const d=page.getByRole("dialog");await d.getByLabel("Görüntü kalitesi").selectOption("akici");
  await d.locator('input[type="range"]').focus();await page.keyboard.press("End");
  await expect(d.locator('input[type="range"]')).toHaveValue("1.65");
  await d.getByRole("button",{name:"Paneli kapat"}).click();
  await page.getByRole("navigation",{name:"Tur modu"}).locator('a[href*="/santiye"]').click();
  await expect(page.locator("main[data-kara-mode=santiye]")).toHaveAttribute("data-kara-state","ready",{timeout:65000});
  await page.getByRole("button",{name:"Tur ayarları"}).click();
  await expect(d.getByLabel("Görüntü kalitesi")).toHaveValue("akici");await expect(d.locator('input[type="range"]')).toHaveValue("1.65");
});

test("four source kitchen inspections restore the normal camera and leave personal arrangements untouched",async({page})=>{
  await open(page,"/normal?oda=d11-mutfak");
  for(const unit of ["d11","d12","d13","d14"]){
    const room=unit+"-mutfak", cv=page.locator("canvas"),select=page.getByRole("combobox",{name:"Oda",exact:true});
    await select.selectOption(room);await expect(page.locator("[data-kara-room]")).toHaveAttribute("data-kara-room",room);
    const b=page.getByRole("button",{name:"Kombi yerini incele"});await expect(b).toBeVisible();
    const before=await pose(page),stored=await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.includes("ihsan-erbulut.layout")).map(k=>localStorage[k]));
    await b.click();await expect(cv).toHaveAttribute("data-erbulut-boiler",room);
    await expect(page.getByRole("status").filter({hasText:"13 cm"})).toBeVisible();
    await page.getByRole("button",{name:"Normal görünüme dön"}).click();
    await expect(cv).not.toHaveAttribute("data-erbulut-boiler",room);
    await expect.poll(async()=>{const after=await pose(page);return Math.hypot(after[0]-before[0],after[1]-before[1]);}).toBeLessThan(.04);
    await b.click();await select.selectOption(unit+"-oturma");await expect(cv).not.toHaveAttribute("data-erbulut-boiler",room);
    expect(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.includes("ihsan-erbulut.layout")).map(k=>localStorage[k]))).toEqual(stored);
  }
});
