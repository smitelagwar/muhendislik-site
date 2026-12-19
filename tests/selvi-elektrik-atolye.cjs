// Local or deployed end-to-end gate. node tests/selvi-elektrik-atolye.cjs [baseURL] [screenshotFolder]
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const { chromium } = require("playwright");
const src = path.join(__dirname, "..");
const { schematicRoute, conflict } = require(
  path.join(src, "src/app/sanal-tur/elektrik/evidence.ts"),
);
const { objects, paths } = require(
  path.join(src, "public/selvi-santiye/elektrik.json"),
);
const rooms = require(path.join(src, "public/selvi/rooms.json"));
const base = process.argv[2] || "http://127.0.0.1:3216";
const capture = process.argv[3];
let joins = 0;
for (const o of objects.filter(
  (o) => o[0] && o[1] && !["panel", "dtk"].includes(o[2]),
)) {
  const panel = objects.find(
    (v) => v[0] === o[0] && v[2] === (o[1] === 11 ? "dtk" : "panel"),
  );
  const d = schematicRoute(paths, panel, o, o[1]);
  assert.ok(
    d.startsWith("M" + panel[9] + "," + panel[10] + "L"),
    JSON.stringify(o),
  );
  assert.ok(d.endsWith("L" + o[9] + "," + o[10]));
  joins++;
}
assert.equal(joins, 372);
assert.equal(
  objects.filter((o) => conflict(o, rooms[o[8] - 1].label)).length,
  12,
);
assert.equal(objects.filter((o) => o[11] === 6).length, 32);
console.log(
  "Data OK: 372 endpoint paths, 12 placement reviews, 32 concrete faces",
);
const main = async () => {
  let b;
  try {
    b = await chromium.launch({
      channel: "chrome",
      headless: true,
      args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
    });
    const p = await b.newPage({ viewport: { width: 1366, height: 820 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(9000);
    const shot = async (name) => {
      if (capture) {
        await p.waitForTimeout(500);
        fs.mkdirSync(capture, { recursive: true });
        await p.screenshot({
          path: path.join(capture, name + ".png"),
          timeout: 15000,
        });
      }
    };
    const btn = (name) => p.getByRole("button", { name, exact: true });
    const open = () => btn("Hatları incele").click();
    const wait = () =>
      p.locator("[data-walk=ready]").waitFor({ timeout: 65000 });
    await p.goto(base + "/sanal-tur/elektrik?oda=8", {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    await wait();
    console.log("3D ready");
    assert.equal(await p.locator('select[aria-label="Oda"]').inputValue(), "8");
    const stages = p.getByRole("group", { name: "3B tesisat evresi" });
    for (const [name, tag] of [
      ["Tabliye", "slab"],
      ["Son montaj", "finish"],
      ["Duvar", "rough"],
    ]) {
      const control = stages.getByRole("button", { name: new RegExp(name) });
      await control.click();
      assert.equal(await control.getAttribute("aria-pressed"), "true");
      await shot(tag);
    }
    await open();
    await p.locator("summary").filter({ hasText: "Yapım sırası" }).click();
    assert.equal(await p.getByRole("img", { name: /örnek tavan/ }).count(), 1);
    await shot("section");
    await p.locator("summary").filter({ hasText: "Yapım sırası" }).click();
    await btn("L8 · Fırın").click();
    let info = p.locator('section[aria-label="Seçili uç"]');
    assert.match(await info.innerText(), /2,29/);
    await btn("Bağlantıyı çiz").click();
    assert.equal(await btn("İzi kapat").getAttribute("aria-pressed"), "true");
    await shot("oven-plan");
    await btn("İzi kapat").click();
    assert.equal(await p.locator("path[pathLength]").count(), 0);
    await btn("Bağlantıyı çiz").click();
    assert.equal(await p.locator("path[pathLength]").count(), 1);
    assert.notEqual(
      await p
        .locator("path[pathLength]")
        .evaluate((el) => getComputedStyle(el).animationName),
      "none",
    );
    await btn("Seçili ucu 3B’de gör").click();
    assert.match(await p.getByRole("status").innerText(), /Fırın/);
    await shot("oven-focus");
    await open();
    await btn("Zayıf akım").click();
    await p.getByRole("button", { name: /^TV · CAT6 Mutfak · DTK/ }).click();
    assert.match(await info.innerText(), /tezgâh altı/);
    assert.equal(await info.getByRole("img").count(), 1);
    await btn("3B denetim işaretini gör").click();
    await shot("kitchen-review");
    await open();
    await p.getByLabel("Elektrik panosu").selectOption("12");
    await btn("L3 · Priz").click();
    assert.ok(await p.getByText(/Planda 25 priz/).isVisible());
    await btn("Zayıf akım").click();
    await p.getByRole("button", { name: /^TV · CAT6 Mutfak · DTK/ }).click();
    assert.match(await info.innerText(), /fırın dolabı/);
    await p.setViewportSize({ width: 390, height: 844 });
    await p.emulateMedia({ reducedMotion: "reduce" });
    await btn("Bağlantıyı çiz").click();
    assert.equal(
      await p
        .locator("path[pathLength]")
        .evaluate((el) => getComputedStyle(el).animationName),
      "none",
    );
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await p.locator('section[aria-label="Seçili uç"]').scrollIntoViewIfNeeded();
    await shot("mobile-review");
    await btn("Kapat").click();
    assert.equal(await p.getByLabel("Oda", { exact: true }).inputValue(), "8");
    assert.equal(
      await p
        .getByRole("button", { name: "Hatları incele", exact: true })
        .innerText()
        .then((t) => t.includes("T9")),
      false,
    );
    await open();
    await p.getByLabel("Elektrik panosu").selectOption("12");
    await btn("Zayıf akım").click();
    await p.getByRole("button", { name: /^TV · CAT6 Mutfak · DTK/ }).click();
    await btn("3B denetim işaretini gör").click();
    assert.equal(await p.getByLabel("Oda", { exact: true }).inputValue(), "33");
    await shot("mobile-room");
    await p.goto(base + "/sanal-tur/santiye?oda=8", {
      waitUntil: "domcontentloaded",
      timeout: 45000,
    });
    await wait();
    assert.equal(await btn("Hatları incele").count(), 0);
    assert.deepEqual(errors, []);
    console.log(
      "PASS: 3 phases; cutaway; L8; 2 weak-current kitchens; graph replay; D12 L3; mobile reduced motion; plain construction tour",
    );
  } finally {
    await b?.close();
  }
};
const deadline = setTimeout(() => {
  console.error("Test time budget exceeded");
  process.exit(2);
}, 220000);
main().then(
  () => {
    clearTimeout(deadline);
    process.exit(0);
  },
  (e) => {
    clearTimeout(deadline);
    console.error(e);
    process.exit(1);
  },
);
