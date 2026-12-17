import { build } from "esbuild";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("salt okunur dosya, üç ayrı bağlamda kamera ve lazer", { timeout: 150000 }, async () => {
  const result = await build({
    stdin: {
      contents: `
 import React from "react";
 import {createRoot} from "react-dom/client";
 import Studio from "./src/app/sanal-tur/canli/studio";
 import {createTour} from "./src/app/sanal-tur/tour";
 import {connectTours} from "./src/app/sanal-tur/canli/link";
 import rooms from "./public/selvi/rooms.json";
 if(location.search){
  const canvas=document.createElement("canvas");document.body.append(canvas);
  canvas.style.cssText="width:96vw;height:90vh";
  const abort=new AbortController();
  const self=location.search.slice(1);
  createTour(canvas,rooms,rooms[0],abort.signal,()=>{},()=>{},()=>{},()=>{},()=>{}, {mode:self==="M"?"host":"viewer",units:[10]}).then(async app=>{
   const bus={async connect(){},disconnect(){},send(p){if(p.type==="pose")window.broadcast=p;if(p.type==="laser")window.laser=p;if(p.type==="ready")window.ready=p.poseSeq},onEvent(fn){window.receive=fn;return ()=>{}}};
   await connectTours(app,canvas,bus,"2f1946e0-12cf-4dcd-9396-8ddb19533e29",1,self,"M",new Map([["M","M"],["U","U"],["V","V"]]),()=>1,()=>{},abort.signal);
   window.app=app;
  });
 }else createRoot(document.getElementById("root")).render(<Studio/>);`,
      resolveDir: process.cwd(),
      loader: "tsx",
    },
    external: ["/selvi/*"],
    bundle: true,
    write: false,
    outfile: "index.js",
    jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: [
      {
        name: "local",
        setup(b) {
          b.onResolve({ filter: /account-provider|^next\/link$/ }, (args) => ({
            namespace: "mock",
            path: args.path,
          }));
          b.onLoad({ filter: /.*/, namespace: "mock" }, () => ({
            contents: 'export const useBelgeAccountOptional=()=>({});export default "a"',
          }));
        },
      },
    ],
  });
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  try {
    const pages=[];
    for (const width of [1100, 390, 800]) {
      const context = await browser.newContext({ viewport: { width, height: 720 } });
      const page = await context.newPage();
      const unexpected = [];
      page.on("pageerror", (e) => {
        console.error(e.message);
        unexpected.push(e.message);
      });
      await page.route("**/*", async (route) => {
        const u = new URL(route.request().url());
        if (u.origin !== "http://localhost") return route.abort();
        if (u.pathname === "/")
          return route.fulfill({
            contentType: "text/html",
            body: '<link rel="stylesheet" href="/index.css"><div id="root"></div><script src="/index.js"></script>',
          });
        if (/^\/index\.(css|js)$/.test(u.pathname))
          return route.fulfill({
            contentType: u.pathname.endsWith("css") ? "text/css" : "text/javascript",
            body: Buffer.from(
              result.outputFiles.find((f) => f.path.endsWith(u.pathname.slice(1))).contents,
            ),
          });
        if (/^\/selvi(?:-8ee10db5)?\/[\w.-]+$/.test(u.pathname))
          return route.fulfill({ body: await readFile("public" + u.pathname) });
        unexpected.push(u.pathname);
        return route.abort();
      });
      page.setDefaultTimeout(18000);
      if(width!==800){
      await page.goto("http://localhost/");
      const fixture=JSON.parse(await readFile("tests/canli-tur/example.json","utf8"));
      if(width===1100){
        for(const [data,message] of [
          ["{","JSON okunamadı."],
          [" ".repeat(2097153),"Dosya 2 MiB sınırını aşıyor."],
          [JSON.stringify({schema:"selvi-layout-v1"}),"Kişisel yerleşim dosyası."],
          [JSON.stringify({...fixture,sceneVersion:"other"}),"Gerekli sahne sürümü bulunamadı."],
          [JSON.stringify({...fixture,role:"owner"}),"Belge eksik veya geçersiz"]
        ]){
          await page.locator("input[type=file]").setInputFiles({name:"test.json",mimeType:"application/json",buffer:Buffer.from(data)});
          await page.getByText(message).waitFor();
          assert.equal(await page.getByText("Dosyadan gez").count(),0);
        }
      }
      await page.locator("input[type=file]").setInputFiles("tests/canli-tur/example.json");
      await page.getByText("Dosyadan gez").click();
      await page.getByText("Önceyi göster").click();
      await page.getByText("Sonrayı göster").click();
      await page.waitForFunction(
        () =>
          document.querySelector("canvas")?.width > 300 &&
          document.querySelector("select")?.value === "1",
      );
      await page.getByText("Mutfak · P-01", { exact: true }).click();
      await page.waitForFunction(() => document.querySelector("select")?.value === "8");
      assert.equal(await page.getByText("Not ekle").count(), 0);
      assert.deepEqual(unexpected, []);
      const [download]=await Promise.all([page.waitForEvent("download"),page.getByText("Görüşme JSON indir").click()]);
      assert.deepEqual(JSON.parse(await readFile(await download.path(),"utf8")),fixture);
      }
      pages.push(page);
      await page.goto("http://localhost/?"+(width===800?"M":width===390?"U":"V"));
      await page.waitForFunction(() => !!window.app);
      await page.evaluate(() => {
        const camera = {
          x: 7.5,
          y: 4,
          z: 1.54,
          yaw: -1.57,
          pitch: -0.21,
          aspect: 1.75,
          fovDeg: 62,
          night: true,
          unit: 10,
          roomId: 8,
          seq: 1,
        };
        const packet = {
          v: 1,
          type: "pose",
          sessionId: "2f1946e0-12cf-4dcd-9396-8ddb19533e29",
          epoch: 1,
          seq: 1,
          camera,
        };
        if(location.search==="?M")return window.app.follow(camera);
        window.receive("M", packet);
        window.receive("U", { ...packet, seq: 5, camera: { ...camera, seq: 5, x: 8 } });
      });
      if(width===800)continue;
      await page.waitForFunction(() => window.ready === 1);
      await page.keyboard.down("w");
      await page.mouse.move(120, 200);
      await page.mouse.down();
      await page.mouse.move(200, 300);
      await page.mouse.up();
      await page.evaluate(() => {
        window.app.stick(1, 1);
        window.app.reset();
      });
      await page.evaluate(
        () =>
          new Promise((done) =>
            requestAnimationFrame(() => requestAnimationFrame(() => done(true))),
          ),
      );
      const pose = await page.evaluate(() => window.app.cameraState());
      assert.equal(pose.roomId, 8);
      assert.equal(pose.x, 7.5);
      assert.equal(pose.y, 4);
      assert.equal(pose.pitch, -0.21);
      assert.equal(pose.aspect, 1.75);
      assert.equal(pose.night, true);
      assert.deepEqual(unexpected, []);
    }
    await pages[2].waitForFunction(()=>window.broadcast?.camera.roomId===8);
    const current=await pages[2].evaluate(()=>window.broadcast);
    current.seq+=10;
    await Promise.all(pages.slice(0,2).map(async page=>{
      await page.evaluate(p=>window.receive("M",p),current);
      await page.waitForFunction(n=>window.ready===n,current.camera.seq);
    }));
    const laser=await pages[1].evaluate(()=>{
      window.laser=null;
      const c=document.querySelector("canvas"),r=c.getBoundingClientRect();
      for(const dy of [0,-.06,-.12,-.18,.06]){
       c.dispatchEvent(new PointerEvent("pointerdown",{clientX:r.left+r.width/2,clientY:r.top+r.height/2+dy*r.width}));
       if(window.laser)break;
      }
      return window.laser;
    });
    assert.ok(laser?.world);
    assert.equal(laser.roomId,8);
    const points=await Promise.all(pages.map(p=>p.evaluate(packet=>{
      window.receive("U",packet);
      return window.app.projection().scene.children.find(o=>o.isSprite)?.position.toArray();
    },laser)));
    assert.ok(points.every(Boolean));
    for(const point of points)assert.ok(Math.hypot(...point.map((v,i)=>v-laser.world[i]))<.03);
    await Promise.all(pages.map(p=>p.waitForFunction(()=>!window.app.projection().scene.children.some(o=>o.isSprite))));
    await Promise.all(pages.map(p=>p.context().close()));
  } finally {
    await browser.close();
  }
});
