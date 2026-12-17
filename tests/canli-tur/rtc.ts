import { build } from "esbuild";
import { chromium } from "playwright";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { handle } from "../../src/lib/canli-tur/server/service";
import sample from "./example.json";
const long = process.env.TOUR_SOAK === "1";
let polls = 0,
  size = 0;
test(
  "WebRTC: üç uç, çift yön ses, izin reddi, susturma, çıkarma, HTTP yedeği",
  { timeout: long ? 1320000 : 60000 },
  async () => {
    const db = new PGlite();
    const browser = await chromium.launch({
      channel: "chrome",
      args: [
        "--use-fake-device-for-media-stream",
        "--autoplay-policy=no-user-gesture-required",
      ],
    });
    try {
      await db.exec(
        "CREATE TABLE belge_account_users(id uuid PRIMARY KEY, username_display text);" +
          readFileSync("db/migrations/013_canli_tur.sql", "utf8"),
      );
      const users = Array.from({ length: 3 }, () => crypto.randomUUID());
      for (const [i, u] of users.entries())
        await db.query("INSERT INTO belge_account_users VALUES($1,$2)", [
          u,
          String(i),
        ]);
      const identity = (_: string, v: string) => v;
      const call = (i: number, path: string[], body: unknown) =>
        handle(
          {
            query: async (sql, args) =>
              (await db.query<Record<string, unknown>>(sql, args)).rows,
            encrypt: identity,
            decrypt: identity,
          },
          users[i],
          path,
          body,
        );
      const { id, host } = (await call(0, [], sample)) as {
        id: string;
        host: string;
      };
      const js = (
        await build({
          stdin: {
            contents: `
 import {LiveRoom} from "./src/lib/canli-tur/transport";
 window.start=async options=>{
 window.r=new LiveRoom({...options,epoch:1,post:async(...args)=>{const v=await window.bridge(...args);if(v.error)throw {status:v.error};return v},
 onPeers:p=>window.peers=p,onStatus:s=>window.status=s,onAudio:s=>window.sound=s,onExit:s=>window.reason=s,onRevision:()=>{},onEvent:(_,p)=>{window.packet=p;(window.times??=[]).push(Date.now()-p.seq)}});
 window.send=seq=>r.send({type:"changed",seq,v:1,sessionId:options.sessionId,epoch:1,revision:seq});
 window.flow=async()=>{const pc=[...r.links.values()].find(l=>l.peer.username==="0"||l.peer.username==="1")?.pc;if(!pc)return false;
 return [...(await pc.getStats()).values()].some(row=>row.type==="inbound-rtp"&&row.totalAudioEnergy>0)};
 await r.connect()
 };`,
            resolveDir: process.cwd(),
          },
          write: false,
          bundle: true,
        })
      ).outputFiles[0].text;
      const pages = await Promise.all(
        users.map(async (_, i) => {
          if (i)
            await call(i, ["join"], {
              invite: (
                (await call(0, [id, "invites"], { host })) as { invite: string }
              ).invite,
            });
          const page = await browser.newPage({
            permissions: i === 2 ? [] : ["microphone"],
          });
          await page.route("https://localhost/**", (r) =>
            r.fulfill({ contentType: "text/html", body: "<html></html>" }),
          );
          await page.goto("https://localhost/");
          await page.exposeFunction("bridge", async (a: string, b: unknown) => {
            try {
              const result = await call(i, [id, a], b);
              polls++;
              size += JSON.stringify([b, result]).length;
              return result;
            } catch (e) {
              return { error: (e as { status: number }).status ?? 500 };
            }
          });
          await page.addScriptTag({ content: js });
          await page.evaluate(
            "start(" +
              JSON.stringify({ sessionId: id, host: i ? undefined : host }) +
              ")",
          );
          return page;
        }),
      );
      const [a, b, c] = pages;
      await Promise.all(
        pages.map((p) =>
          p.waitForFunction("peers.length===2&&status==='Canlı'", undefined, {
            timeout: 18000,
          }),
        ),
      );
      await a.evaluate("send(1)");
      await Promise.all(
        [b, c].map((p) =>
          p.waitForFunction("window.packet?.seq===1", undefined, {
            timeout: 2000,
          }),
        ),
      );
      await Promise.all(
        pages.map((p) => p.evaluate("r.listen().then(()=>r.microphone(true))")),
      );
      assert.equal(await c.evaluate("sound"), "Mikrofon izni verilmedi");
      await Promise.all(
        [a, b].map((p) =>
          p.waitForFunction("flow()", undefined, { timeout: 8000 }),
        ),
      );
      if (long) {
        const started = Date.now();
        await a.evaluate("window.t=setInterval(()=>send(Date.now()),67)");
        for (let i = 1; i <= 20; i++) {
          await new Promise((resolve) => setTimeout(resolve, 60000));
          console.log(
            i,
            Date.now() - started,
            polls,
            size,
            await Promise.all(
              pages.map((p) =>
                p.evaluate(
                  "({status,events:window.times?.length,age:Date.now()-window.packet?.seq})",
                ),
              ),
            ),
          );
        }
        await a.evaluate("clearInterval(t)");
        for (const page of [b, c]) {
          const times = await page.evaluate<number[]>("times.slice(1)");
          times.sort((a, b) => a - b);
          console.log(
            "count, median, p95, max",
            times.length,
            times[Math.floor(times.length / 2)],
            times[Math.floor(times.length * 0.95)],
            times.at(-1),
          );
          assert.ok(times.length > 14000);
        }
      }
      await a.evaluate("r.mute(peers.find(p=>p.username==='1').id,true)");
      await b.waitForFunction(
        "!r.local&&sound==='Mühendis mikrofonu kapattı'",
        undefined,
        { timeout: 7000 },
      );
      await call(0, [id, "members"], {
        host,
        userId: users[1],
        review: false,
        revoke: true,
      });
      await b.waitForFunction("window.reason&&r.links.size===0", undefined, {
        timeout: 7000,
      });
      await c.evaluate("for(const l of r.links.values())l.pc.close()");
      await a.evaluate("send(Number.MAX_SAFE_INTEGER)");
      await c.waitForFunction(
        "window.packet?.seq===Number.MAX_SAFE_INTEGER && status.includes('Sunucu')",
        undefined,
        { timeout: 8000 },
      );
      await Promise.all(pages.map((p) => p.evaluate("r.disconnect()")));
    } finally {
      await browser.close();
      await db.close();
    }
  },
);
