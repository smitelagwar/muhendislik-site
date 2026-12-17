import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { randomUUID } from "node:crypto";
const base =
  process.env.TOUR_PRODUCTION === "yes"
    ? "https://muhendislik-site.vercel.app"
    : "http://localhost:3168";
const api = "/api/sanal-tur/canli",
  accounts = "/api/belgeler/hesap/";
const doc = JSON.parse(
  await readFile(new URL("example.json", import.meta.url)),
);
async function request(
  page,
  path,
  data,
  status = 200,
  method = data ? "POST" : "GET",
) {
  const r = await page.request.fetch(base + path, {
    method,
    data,
    headers: { origin: base },
    timeout: 30000,
  });
  assert.equal(r.status(), status, path.split("/").pop());
  return r.json().catch(() => null);
}
test(
  "iki ayrı tarayıcıda üyelik, davet, RTC ses, tekrar bağlanma, arşiv",
  { timeout: 200000 },
  async (t) => {
    const browsers = [],
      created = [],
      failures = [];
    t.after(async () => {
      try {
        const results = await Promise.allSettled(
          created.map(({ page, password }) =>
            request(
              page,
              accounts + "hesap",
              { password, confirmation: "SIL" },
              200,
              "DELETE",
            ),
          ),
        );
        assert.ok(
          results.every((r) => r.status === "fulfilled"),
          "test hesabı temizleme",
        );
        console.log("cleaned", results.length);
      } finally {
        await Promise.all(browsers.map((b) => b.close()));
      }
    });
    async function user() {
      const browser = await chromium.launch({
        channel: "chrome",
        args: [
          "--autoplay-policy=no-user-gesture-required",
          "--use-fake-device-for-media-stream",
          "--use-fake-ui-for-media-stream",
          "--enable-unsafe-swiftshader",
        ],
      });
      browsers.push(browser);
      const page = await browser.newPage({ permissions: ["microphone"] });
      page.setDefaultTimeout(40000);
      page.on("pageerror", (e) => failures.push(e.name));
      page.on("response", (r) => {
        if (r.status() >= 500 && r.url().includes(api))
          failures.push(r.status());
      });
      page.on("response", (r) => {
        if (r.status() >= 400 && r.url().includes(api))
          console.log(
            "response",
            r.status(),
            new URL(r.url()).pathname.split("/").pop(),
          );
      });
      await page.addInitScript(() => {
        window.pcs = [];
        window.captured = [];
        const getMedia = navigator.mediaDevices.getUserMedia.bind(
          navigator.mediaDevices,
        );
        navigator.mediaDevices.getUserMedia = async (opts) => {
          const stream = await getMedia(opts);
          window.captured.push(...stream.getAudioTracks());
          return stream;
        };
        window.RTCPeerConnection = class extends RTCPeerConnection {
          constructor(...args) {
            super(...args);
            window.pcs.push(this);
          }
        };
      });
      const password = randomUUID();
      const { user } = await request(
        page,
        accounts + "kayit",
        { username: "tur_" + randomUUID().slice(0, 12), password },
        201,
      );
      created.push({ page, password, user });
      return page;
    }
    const a = await user(),
      b = await user();
    const { id, host } = await request(a, api, doc);
    const room = api + "/" + id;
    await request(b, room + "/state", null, 404);
    const { invite } = await request(a, room + "/invites", { host });
    await a.goto(base + "/sanal-tur/canli", { waitUntil: "domcontentloaded" });
    await a.evaluate(
      ({ id, host }) => sessionStorage.setItem("host-" + id, host),
      { id, host },
    );
    await a.goto(base + "/sanal-tur/canli?id=" + id, {
      waitUntil: "domcontentloaded",
    });
    await b.goto(
      base + "/sanal-tur/katil#davet=" + encodeURIComponent(invite),
      { waitUntil: "domcontentloaded" },
    );
    const live = () =>
      Promise.all(
        [a, b].map((p) =>
          p.waitForFunction(
            () =>
              document.querySelector("[data-live-status]")?.textContent ===
              "Canlı",
          ),
        ),
      );
    const click = (p, name) =>
      p.getByRole("button", { name, exact: true }).click();
    await live();
    console.log("joined");
    await click(b, "Sesi aç");
    await click(a, "Mikrofonu aç");
    await b.waitForFunction(async () => {
      for (const pc of window.pcs) {
        if (pc.connectionState !== "connected") continue;
        for (const r of (await pc.getStats()).values())
          if (
            r.type === "inbound-rtp" &&
            r.kind === "audio" &&
            r.totalAudioEnergy > 0
          )
            return true;
      }
    });
    console.log("received audio");
    await click(a, "Mikrofonu kapat");
    await a.waitForFunction(
      () =>
        window.captured.length > 0 &&
        window.captured.every((t) => t.readyState === "ended"),
    );
    await b.context().setOffline(true);
    await b.waitForTimeout(2500);
    await b.context().setOffline(false);
    const count = await b.evaluate(() => window.pcs.length);
    await click(b, "Yeniden bağlan");
    await b.waitForFunction(
      (n) =>
        window.pcs.slice(n).some((pc) => pc.connectionState === "connected"),
      count,
    );
    await live();
    console.log("reconnected");
    const state = await request(a, room + "/state");
    await request(a, room + "/finish", {
      host,
      operationId: randomUUID(),
      epoch: state.epoch,
      baseRevision: state.revision,
      batch: [{ type: "lighting.set", value: "night" }],
      policy: "free",
    });
    const review = await request(b, room + "/state");
    assert.equal(review.state, "closed");
    await a.reload({ waitUntil: "domcontentloaded" });
    const [download] = await Promise.all([
      a.waitForEvent("download"),
      click(a, "Görüşme JSON indir"),
    ]);
    const file = JSON.parse(await readFile(await download.path()));
    assert.deepEqual(file, review.document);
    const copy = await request(b, api + "/import", {
      operationId: randomUUID(),
      document: file,
    });
    assert.deepEqual(
      (await request(b, api + "/" + copy.id + "/state")).document,
      file,
    );
    await request(a, room + "/members", {
      userId: created[1].user.id,
      revoke: true,
      review: false,
    });
    await request(b, room + "/state", null, 404);
    assert.deepEqual(failures, []);
  },
);
